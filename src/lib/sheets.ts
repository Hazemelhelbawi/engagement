import { getAppsScriptEnv, getGoogleSheetsEnv } from "./env";
import { normalizePersonName } from "./person-name";
import { normalizeWhatsapp, whatsappChatUrl } from "./whatsapp";
import type { ContactAccountRecord, GuestBook, RsvpInput, RsvpRecord } from "../types/rsvp";

const ALLOWED_SCRIPT_HOSTS = new Set(["script.google.com", "script.googleusercontent.com"]);

export class SheetsError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "SheetsError";
    this.code = code;
  }
}

type FetchLike = typeof fetch;

type ScriptSuccess = {
  ok: true;
  submission?: unknown;
  rsvps?: unknown;
  accounts?: unknown;
  deletedId?: unknown;
};

const inflight = new Map<string, Promise<RsvpRecord>>();

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

type SubmissionFallbacks = {
  primaryName?: string;
  guestName?: string | null;
};

function contactFromRow(row: Record<string, unknown>, primaryKey: string, legacyKey: string) {
  return normalizeWhatsapp(row[primaryKey] ?? row[legacyKey]);
}

export function parseSubmission(input: unknown, fallbacks?: SubmissionFallbacks): RsvpRecord {
  if (!input || typeof input !== "object") throw new SheetsError("server_error");
  const row = input as Record<string, unknown>;
  const id = stringValue(row.id);
  const primary = contactFromRow(row, "primaryWhatsapp", "primaryInstagram");
  if (!id || !primary) throw new SheetsError("server_error");

  let primaryName = normalizePersonName(row.primaryName) ?? stringValue(row.primaryName);
  if (!primaryName && fallbacks?.primaryName) {
    primaryName = normalizePersonName(fallbacks.primaryName) ?? stringValue(fallbacks.primaryName);
  }
  if (!primaryName) throw new SheetsError("server_error");

  const hasPlusOne = row.hasPlusOne === true;
  const guest = hasPlusOne ? contactFromRow(row, "guestWhatsapp", "guestInstagram") : null;

  let guestName = hasPlusOne ? normalizePersonName(row.guestName) ?? stringValue(row.guestName) : null;
  if (hasPlusOne && !guestName && fallbacks?.guestName) {
    guestName = normalizePersonName(fallbacks.guestName) ?? stringValue(fallbacks.guestName);
  }
  if (hasPlusOne && guestName === "") guestName = null;

  const totalAttendees = hasPlusOne ? 2 : 1;

  const primaryWhatsappUrl =
    stringValue(row.primaryWhatsappUrl) || stringValue(row.primaryInstagramUrl) || whatsappChatUrl(primary);
  const guestWhatsappUrl = guest
    ? stringValue(row.guestWhatsappUrl) || stringValue(row.guestInstagramUrl) || whatsappChatUrl(guest)
    : null;

  return {
    id,
    primaryName,
    primaryWhatsapp: primary,
    primaryWhatsappUrl,
    guestName,
    guestWhatsapp: guest,
    guestWhatsappUrl,
    hasPlusOne,
    totalAttendees,
    submittedAt: stringValue(row.submittedAt),
  };
}

export function parseGuestBook(input: { rsvps?: unknown; accounts?: unknown }): GuestBook {
  if (!Array.isArray(input.rsvps) || !Array.isArray(input.accounts)) {
    throw new SheetsError("server_error");
  }

  return {
    rsvps: input.rsvps.flatMap((row) => {
      const parsed = parseListedRsvp(row);
      return parsed ? [parsed] : [];
    }),
    accounts: input.accounts.flatMap((row) => {
      const parsed = parseAccount(row);
      return parsed ? [parsed] : [];
    }),
  };
}

function parseListedRsvp(input: unknown): RsvpRecord | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const id = stringValue(row.id);
  const primary = contactFromRow(row, "primaryWhatsapp", "primaryInstagram");
  if (!id || !primary) return null;

  const primaryName = normalizePersonName(row.primaryName) ?? stringValue(row.primaryName);
  const hasPlusOne = row.hasPlusOne === true;
  const guest = hasPlusOne ? contactFromRow(row, "guestWhatsapp", "guestInstagram") : null;
  const guestName = hasPlusOne ? normalizePersonName(row.guestName) ?? stringValue(row.guestName) : null;
  const totalValue = hasPlusOne
    ? 2
    : typeof row.totalAttendees === "number"
      ? row.totalAttendees
      : Number(row.totalAttendees);
  const primaryWhatsappUrl =
    stringValue(row.primaryWhatsappUrl) || stringValue(row.primaryInstagramUrl) || whatsappChatUrl(primary);
  const guestWhatsappUrl = guest
    ? stringValue(row.guestWhatsappUrl) || stringValue(row.guestInstagramUrl) || whatsappChatUrl(guest)
    : null;

  return {
    id,
    primaryName,
    primaryWhatsapp: primary,
    primaryWhatsappUrl,
    guestName,
    guestWhatsapp: guest,
    guestWhatsappUrl,
    hasPlusOne,
    totalAttendees: hasPlusOne ? 2 : Number.isFinite(totalValue) && totalValue === 1 ? 1 : 1,
    submittedAt: stringValue(row.submittedAt),
  };
}

function parseAccount(input: unknown): ContactAccountRecord | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const username = normalizeWhatsapp(row.username);
  const submissionId = stringValue(row.submissionId);
  const accountType = stringValue(row.accountType);
  if (!username || !submissionId || !accountType) return null;

  const associated = stringValue(row.associatedPrimary);
  const fullName = stringValue(row.fullName);
  const profileUrl = stringValue(row.profileUrl) || whatsappChatUrl(username) || "";
  return {
    username,
    fullName,
    profileUrl,
    accountType,
    associatedPrimary: associated ? normalizeWhatsapp(associated) : null,
    submissionId,
  };
}

/**
 * Apps Script web apps POST to script.google.com, then 302 to an echo URL on
 * script.googleusercontent.com. That second hop must be GET (POST returns 405).
 */
export async function postToAppsScript(payload: Record<string, unknown>, fetchImpl: FetchLike = fetch) {
  const config = getAppsScriptEnv();
  if (!config) throw new SheetsError("not_configured");

  const endpoint = new URL(config.url);
  const secret = config.secret;
  if (!ALLOWED_SCRIPT_HOSTS.has(endpoint.hostname)) {
    throw new SheetsError("not_configured");
  }

  const body = JSON.stringify({ ...payload, secret });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    let response = await fetchImpl(endpoint.toString(), {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
      cache: "no-store",
      signal: controller.signal,
    });

    for (let hop = 0; hop < 8 && response.status >= 300 && response.status < 400; hop += 1) {
      const location = response.headers.get("location");
      if (!location) throw new SheetsError("unreachable");
      const next = new URL(location, endpoint);
      if (next.hostname === "accounts.google.com") {
        throw new SheetsError("script_not_public");
      }
      if (next.protocol !== "https:" || !ALLOWED_SCRIPT_HOSTS.has(next.hostname)) {
        throw new SheetsError("unreachable");
      }
      response = await fetchImpl(next.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
      });
    }

    if (response.status === 401) {
      throw new SheetsError("script_not_public");
    }

    if (!response || response.status < 200 || response.status >= 300) {
      throw new SheetsError("unreachable");
    }

    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new SheetsError("unreachable");
    }

    if (!data || typeof data !== "object" || !("ok" in data)) {
      throw new SheetsError("unreachable");
    }

    const record = data as { ok: boolean; error?: string };
    if (!record.ok) throw new SheetsError(typeof record.error === "string" ? record.error : "server_error");
    return data as ScriptSuccess;
  } catch (error) {
    if (error instanceof SheetsError) throw error;
    if (error instanceof Error && error.name === "AbortError") throw new SheetsError("timeout");
    throw new SheetsError("unreachable");
  } finally {
    clearTimeout(timeout);
  }
}

async function sendSubmission(input: RsvpInput & { idempotencyKey: string }, fetchImpl: FetchLike) {
  const data = await postToAppsScript(
    {
      action: "submit",
      idempotencyKey: input.idempotencyKey,
      primaryName: input.primaryName,
      primaryInstagram: input.primaryWhatsapp,
      hasPlusOne: input.hasPlusOne,
      guestName: input.guestName,
      guestInstagram: input.guestWhatsapp,
    },
    fetchImpl,
  );
  return parseSubmission(data.submission, {
    primaryName: input.primaryName,
    guestName: input.guestName,
  });
}

async function withSheetsFallback<T>(
  appsScript: () => Promise<T>,
  googleSheets: () => Promise<T>,
): Promise<T> {
  if (getAppsScriptEnv()) {
    try {
      return await appsScript();
    } catch (error) {
      const code = error instanceof SheetsError ? error.code : "";
      if (
        getGoogleSheetsEnv() &&
        (code === "script_not_public" || code === "unreachable" || code === "timeout")
      ) {
        return googleSheets();
      }
      throw error;
    }
  }
  if (getGoogleSheetsEnv()) {
    return googleSheets();
  }
  throw new SheetsError("not_configured");
}

export function submitRsvp(input: RsvpInput & { idempotencyKey: string }, fetchImpl: FetchLike = fetch) {
  const existing = inflight.get(input.idempotencyKey);
  if (existing) return existing;

  const promise = withSheetsFallback(
    () => sendSubmission(input, fetchImpl),
    async () => {
      const mod = await import("./sheets-google-api");
      return mod.googleSheetsSubmit(input, fetchImpl);
    },
  ).finally(() => {
    inflight.delete(input.idempotencyKey);
  });
  inflight.set(input.idempotencyKey, promise);
  return promise;
}

export async function listGuestBook(fetchImpl: FetchLike = fetch) {
  return withSheetsFallback(
    async () => {
      const data = await postToAppsScript({ action: "list" }, fetchImpl);
      return parseGuestBook(data);
    },
    async () => {
      const mod = await import("./sheets-google-api");
      return mod.googleSheetsList(fetchImpl);
    },
  );
}

export async function deleteRsvp(id: string, fetchImpl: FetchLike = fetch) {
  const data = await postToAppsScript({ action: "delete", id }, fetchImpl);
  if (data.deletedId !== id) throw new SheetsError("server_error");
}