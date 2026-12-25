const MIN_DIGITS = 8;
const MAX_DIGITS = 15;

export function normalizeWhatsapp(input: unknown): string | null {
  if (input == null) return null;
  let raw = String(input).trim();
  if (!raw) return null;

  if (/wa\.me\//i.test(raw)) {
    const match = raw.match(/wa\.me\/(\d+)/i);
    if (match) raw = match[1] ?? raw;
  }

  const digits = raw.replace(/[^\d]/g, "");
  if (digits.length < MIN_DIGITS || digits.length > MAX_DIGITS) return null;
  return digits;
}

export function formatWhatsappDisplay(normalized: string | null | undefined): string {
  if (!normalized) return "";
  return `+${normalized}`;
}

export function whatsappChatUrl(normalized: string | null | undefined): string | null {
  if (!normalized) return null;
  return `https://wa.me/${normalized}`;
}