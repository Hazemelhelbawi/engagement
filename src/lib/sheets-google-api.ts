import crypto from "node:crypto";
import { getGoogleSheetsEnv } from "./env";
import { getSheetsAccessToken } from "./google-service-account";
import { normalizePersonName } from "./person-name";
import { normalizeWhatsapp, whatsappChatUrl } from "./whatsapp";
import { SheetsError, parseGuestBook, parseSubmission } from "./sheets";
import type { GuestBook, RsvpInput } from "../types/rsvp";

const RSVP_SHEET = "RSVP Submissions";
const ACCOUNT_SHEET = "WhatsApp Contacts";
const LEDGER_SHEET = "_ledger";
const TIMEZONE = "Africa/Cairo";

type FetchLike = typeof fetch;

function sheetsApiUrl(spreadsheetId: string, path: string) {
  return `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/${path}`;
}

function nowStamp() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

function makeId() {
  return `RSVP-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}

async function sheetsRequest(
  spreadsheetId: string,
  token: string,
  path: string,
  init: RequestInit,
  fetchImpl: FetchLike,
) {
  const response = await fetchImpl(sheetsApiUrl(spreadsheetId, path), {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  return response;
}

async function getValues(
  spreadsheetId: string,
  token: string,
  range: string,
  fetchImpl: FetchLike,
): Promise<string[][]> {
  const response = await sheetsRequest(
    spreadsheetId,
    token,
    `values/${encodeURIComponent(range)}`,
    { method: "GET" },
    fetchImpl,
  );
  if (!response.ok) throw new SheetsError("unreachable");
  const data = (await response.json()) as { values?: string[][] };
  return data.values ?? [];
}

async function appendValues(
  spreadsheetId: string,
  token: string,
  range: string,
  rows: string[][],
  fetchImpl: FetchLike,
) {
  const response = await sheetsRequest(
    spreadsheetId,
    token,
    `values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ values: rows }),
    },
    fetchImpl,
  );
  if (!response.ok) throw new SheetsError("unreachable");
}

function contactDigits(cell: unknown) {
  return normalizeWhatsapp(cell);
}

function buildTakenSets(rsvpRows: string[][], accountRows: string[][]) {
  const taken = new Set<string>();
  for (const row of rsvpRows.slice(1)) {
    const primary = contactDigits(row[2]);
    const guest = contactDigits(row[5]);
    if (primary) taken.add(primary);
    if (guest) taken.add(guest);
  }
  for (const row of accountRows.slice(1)) {
    const user = contactDigits(row[0]);
    if (user) taken.add(user);
  }
  return taken;
}

function rsvpRowsToRecords(rows: string[][]) {
  const records = [];
  for (const row of rows.slice(1)) {
    const id = String(row[0] ?? "").trim();
    const primary = contactDigits(row[2]);
    if (!id || !primary) continue;
    const primaryName = String(row[1] ?? "").trim();
    const hasPlusOne = String(row[7] ?? "").toLowerCase() === "yes";
    const guest = hasPlusOne ? contactDigits(row[5]) : null;
    const guestName = hasPlusOne ? String(row[4] ?? "").trim() || null : null;
    const total = hasPlusOne ? 2 : 1;
    records.push({
      id,
      primaryName,
      primaryInstagram: primary,
      primaryInstagramUrl: String(row[3] ?? "").trim() || whatsappChatUrl(primary),
      guestName,
      guestInstagram: guest,
      guestInstagramUrl: guest ? String(row[6] ?? "").trim() || whatsappChatUrl(guest) : null,
      hasPlusOne,
      totalAttendees: total,
      submittedAt: String(row[9] ?? "").trim(),
    });
  }
  return records;
}

function accountRowsToRecords(rows: string[][]) {
  const records = [];
  for (const row of rows.slice(1)) {
    const username = contactDigits(row[0]);
    const submissionId = String(row[5] ?? "").trim();
    const accountType = String(row[3] ?? "").trim();
    if (!username || !submissionId || !accountType) continue;
    records.push({
      username,
      fullName: String(row[1] ?? "").trim(),
      profileUrl: String(row[2] ?? "").trim() || whatsappChatUrl(username) || "",
      accountType,
      associatedPrimary: contactDigits(row[4]) ?? null,
      submissionId,
    });
  }
  return records;
}

function validateInput(input: RsvpInput) {
  const primaryName = normalizePersonName(input.primaryName);
  if (!primaryName) throw new SheetsError("invalid_name");
  const primary = normalizeWhatsapp(input.primaryWhatsapp);
  if (!primary) throw new SheetsError("invalid_whatsapp");
  if (!input.hasPlusOne) {
    return { primaryName, primary, guestName: null as string | null, guest: null as string | null, hasPlusOne: false, total: 1 };
  }
  const guestName = normalizePersonName(input.guestName);
  if (!guestName) throw new SheetsError("guest_required");
  const guest = normalizeWhatsapp(input.guestWhatsapp);
  if (!guest) throw new SheetsError("guest_required");
  if (guest === primary) throw new SheetsError("guest_same_as_primary");
  return { primaryName, primary, guestName, guest, hasPlusOne: true, total: 2 };
}

export async function googleSheetsSubmit(
  input: RsvpInput & { idempotencyKey: string },
  fetchImpl: FetchLike = fetch,
) {
  const config = getGoogleSheetsEnv();
  if (!config) throw new SheetsError("not_configured");

  const token = await getSheetsAccessToken(config.credentials, fetchImpl);
  const parsed = validateInput(input);

  const ledgerRows = await getValues(config.spreadsheetId, token, `${LEDGER_SHEET}!A:E`, fetchImpl);
  const existingLedger = ledgerRows.slice(1).find((row) => row[0] === input.idempotencyKey);
  if (existingLedger && existingLedger[2] === "committed" && existingLedger[1]) {
    const rsvpRows = await getValues(config.spreadsheetId, token, `${RSVP_SHEET}!A:J`, fetchImpl);
    const match = rsvpRowsToRecords(rsvpRows).find((r) => r.id === existingLedger[1]);
    if (match) return parseSubmission(match, { primaryName: input.primaryName, guestName: input.guestName });
  }

  const [rsvpRows, accountRows] = await Promise.all([
    getValues(config.spreadsheetId, token, `${RSVP_SHEET}!A:J`, fetchImpl),
    getValues(config.spreadsheetId, token, `${ACCOUNT_SHEET}!A:F`, fetchImpl),
  ]);
  const taken = buildTakenSets(rsvpRows, accountRows);
  if (taken.has(parsed.primary)) throw new SheetsError("duplicate_primary");
  if (parsed.guest && taken.has(parsed.guest)) throw new SheetsError("duplicate_guest");

  const id = existingLedger?.[1]?.trim() || makeId();
  const stamp = nowStamp();

  await appendValues(
    config.spreadsheetId,
    token,
    `${LEDGER_SHEET}!A:E`,
    [[input.idempotencyKey, id, "committed", `+${parsed.primary}`, stamp]],
    fetchImpl,
  );

  await appendValues(
    config.spreadsheetId,
    token,
    `${RSVP_SHEET}!A:J`,
    [
      [
        id,
        parsed.primaryName,
        `+${parsed.primary}`,
        whatsappChatUrl(parsed.primary) ?? "",
        parsed.guestName ?? "",
        parsed.guest ? `+${parsed.guest}` : "",
        parsed.guest ? whatsappChatUrl(parsed.guest) ?? "" : "",
        parsed.hasPlusOne ? "Yes" : "No",
        String(parsed.total),
        stamp,
      ],
    ],
    fetchImpl,
  );

  const accountAppends: string[][] = [
    [ `+${parsed.primary}`, parsed.primaryName, whatsappChatUrl(parsed.primary) ?? "", "Primary", "", id ],
  ];
  if (parsed.hasPlusOne && parsed.guest) {
    accountAppends.push([
      `+${parsed.guest}`,
      parsed.guestName ?? "",
      whatsappChatUrl(parsed.guest) ?? "",
      "Additional Guest",
      `+${parsed.primary}`,
      id,
    ]);
  }
  await appendValues(config.spreadsheetId, token, `${ACCOUNT_SHEET}!A:F`, accountAppends, fetchImpl);

  return parseSubmission(
    {
      id,
      primaryName: parsed.primaryName,
      primaryInstagram: parsed.primary,
      primaryInstagramUrl: whatsappChatUrl(parsed.primary),
      guestName: parsed.guestName,
      guestInstagram: parsed.guest,
      guestInstagramUrl: parsed.guest ? whatsappChatUrl(parsed.guest) : null,
      hasPlusOne: parsed.hasPlusOne,
      totalAttendees: parsed.total,
      submittedAt: stamp,
    },
    { primaryName: input.primaryName, guestName: input.guestName },
  );
}

export async function googleSheetsList(fetchImpl: FetchLike = fetch): Promise<GuestBook> {
  const config = getGoogleSheetsEnv();
  if (!config) throw new SheetsError("not_configured");

  const token = await getSheetsAccessToken(config.credentials, fetchImpl);
  const [rsvpRows, accountRows] = await Promise.all([
    getValues(config.spreadsheetId, token, `${RSVP_SHEET}!A:J`, fetchImpl),
    getValues(config.spreadsheetId, token, `${ACCOUNT_SHEET}!A:F`, fetchImpl),
  ]);
  return parseGuestBook({
    rsvps: rsvpRowsToRecords(rsvpRows),
    accounts: accountRowsToRecords(accountRows),
  });
}