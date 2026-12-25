import { normalizePersonName } from "./person-name";
import { normalizeWhatsapp } from "./whatsapp";
import type { RsvpInput } from "../types/rsvp";

const IDEMPOTENCY_KEY =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ValidationResult =
  | { ok: true; value: RsvpInput }
  | {
      ok: false;
      error:
        | "invalid_body"
        | "invalid_name"
        | "invalid_whatsapp"
        | "guest_required"
        | "guest_same_as_primary";
    };

export function isIdempotencyKey(value: unknown): value is string {
  return typeof value === "string" && IDEMPOTENCY_KEY.test(value);
}

export function validateRsvpInput(input: unknown): ValidationResult {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "invalid_body" };
  }

  const body = input as Record<string, unknown>;
  const primaryName = normalizePersonName(body.primaryName);
  if (!primaryName) return { ok: false, error: "invalid_name" };

  const primary = normalizeWhatsapp(body.primaryWhatsapp ?? body.primaryInstagram);
  if (!primary) return { ok: false, error: "invalid_whatsapp" };
  if (typeof body.hasPlusOne !== "boolean") return { ok: false, error: "invalid_body" };

  if (!body.hasPlusOne) {
    return {
      ok: true,
      value: { primaryName, primaryWhatsapp: primary, hasPlusOne: false, guestName: null, guestWhatsapp: null },
    };
  }

  const guestName = normalizePersonName(body.guestName);
  if (!guestName) return { ok: false, error: "guest_required" };

  const guest = normalizeWhatsapp(body.guestWhatsapp ?? body.guestInstagram);
  if (!guest) return { ok: false, error: "guest_required" };
  if (guest === primary) return { ok: false, error: "guest_same_as_primary" };

  return {
    ok: true,
    value: {
      primaryName,
      primaryWhatsapp: primary,
      hasPlusOne: true,
      guestName,
      guestWhatsapp: guest,
    },
  };
}