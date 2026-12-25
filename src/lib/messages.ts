export const rsvpErrorMessage: Record<string, string> = {
  duplicate_primary: "This WhatsApp number is already on the guest list.",
  duplicate_guest: "That guest's WhatsApp number is already on the list.",
  invalid_name: "Enter your full name (at least two characters).",
  invalid_whatsapp: "Enter a valid WhatsApp number (with country code, for example +971501234567).",
  invalid_instagram: "Enter a valid WhatsApp number (with country code, for example +971501234567).",
  guest_required: "For two guests, add the second person's full name and WhatsApp number.",
  guest_same_as_primary: "The second guest needs a different WhatsApp number.",
  invalid_body: "Check the form and try again.",
  rate_limited: "Please wait a little while before trying again.",
  busy: "The guest list is busy. Please try again in a moment.",
  timeout: "That took too long. Please try again.",
  not_configured: "The guest list is not connected yet. Please tell the hosts.",
  unreachable: "We couldn't reach the guest list. Please try again in a moment.",
  script_not_public:
    "We couldn't reach the guest list. Please try again later or contact the hosts directly.",
  sheet_headers_invalid: "The guest list spreadsheet needs to be checked by the hosts.",
  server_error: "We couldn't save your reply. Please try again.",
  forbidden: "This reply can only be sent from the invitation page.",
};

export const deskErrorMessage: Record<string, string> = {
  ...rsvpErrorMessage,
  forbidden: "Open the guest list from the host desk and try again.",
  not_configured: "The guest list is not connected yet. Check the Apps Script connection.",
  unreachable: "We couldn't reach the guest list. Please try again in a moment.",
  script_not_public:
    "Google Apps Script is not public yet. Redeploy the web app with Who has access: Anyone, then open the /exec URL in a private window without signing in — it must show “Engagement guest list.” without a Google login page.",
  server_error: "We couldn't read the guest list. Please try again.",
};

export function messageFor(code: string | undefined, fallback: string) {
  if (!code) return fallback;
  return rsvpErrorMessage[code] ?? fallback;
}

export function deskMessageFor(code: string | undefined, fallback: string) {
  if (!code) return fallback;
  return deskErrorMessage[code] ?? fallback;
}