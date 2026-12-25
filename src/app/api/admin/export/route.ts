import { requireAdmin } from "@/lib/admin-session";
import { toCsv } from "@/lib/csv";
import { formatDisplayName } from "@/lib/instagram";
import { jsonError, publicError, statusForError } from "@/lib/http";
import { isSameOrigin } from "@/lib/origin";
import { listGuestBook, SheetsError } from "@/lib/sheets";
import { formatWhatsappDisplay } from "@/lib/whatsapp";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isSameOrigin(request)) return jsonError("forbidden", 403);

  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const view = new URL(request.url).searchParams.get("view");
  if (view !== "rsvps" && view !== "accounts") return jsonError("invalid_body", 400);

  try {
    const book = await listGuestBook();
    const csv = view === "rsvps" ? rsvpCsv(book.rsvps) : accountCsv(book.accounts);
    const filename = view === "rsvps" ? "rsvp-submissions.csv" : "whatsapp-contacts.csv";

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const code = publicError(error instanceof SheetsError ? error.code : "server_error");
    console.error("Guest list export failed", code);
    return jsonError(code, statusForError(code));
  }
}

function rsvpCsv(rsvps: Awaited<ReturnType<typeof listGuestBook>>["rsvps"]) {
  return toCsv(
    [
      "ID",
      "Primary Name",
      "Primary WhatsApp",
      "Primary WhatsApp Link",
      "Additional Guest Name",
      "Additional Guest WhatsApp",
      "Additional Guest WhatsApp Link",
      "Two Guests",
      "Total Guests",
      "Submission Date",
    ],
    rsvps.map((row) => [
      row.id,
      formatDisplayName(row.primaryName),
      formatWhatsappDisplay(row.primaryWhatsapp),
      row.primaryWhatsappUrl ?? "—",
      row.guestName ? formatDisplayName(row.guestName) : "—",
      row.guestWhatsapp ? formatWhatsappDisplay(row.guestWhatsapp) : "—",
      row.guestWhatsappUrl ?? "—",
      row.hasPlusOne ? "Yes" : "No",
      String(row.totalAttendees),
      row.submittedAt,
    ]),
  );
}

function accountCsv(accounts: Awaited<ReturnType<typeof listGuestBook>>["accounts"]) {
  return toCsv(
    ["WhatsApp Number", "Full Name", "Chat URL", "Account Type", "Associated Primary", "Submission ID"],
    accounts.map((row) => [
      formatWhatsappDisplay(row.username),
      formatDisplayName(row.fullName),
      row.profileUrl,
      row.accountType,
      row.associatedPrimary ? formatWhatsappDisplay(row.associatedPrimary) : "—",
      row.submissionId,
    ]),
  );
}