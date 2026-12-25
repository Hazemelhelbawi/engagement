import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateRsvpInput } from "./validate-rsvp.ts";

describe("validateRsvpInput", () => {
  it("stores one attendee and drops a guest when the answer is no", () => {
    const result = validateRsvpInput({
      primaryName: "Ghada Guest",
      primaryWhatsapp: "+971501234567",
      hasPlusOne: false,
      guestWhatsapp: "+971509998877",
    });
    assert.deepEqual(result, {
      ok: true,
      value: {
        primaryName: "Ghada Guest",
        primaryWhatsapp: "971501234567",
        hasPlusOne: false,
        guestName: null,
        guestWhatsapp: null,
      },
    });
  });

  it("requires guest name and whatsapp for two people", () => {
    const missingGuest = validateRsvpInput({
      primaryName: "Moustafa",
      primaryWhatsapp: "971501111111",
      hasPlusOne: true,
      guestName: null,
      guestWhatsapp: null,
    });
    assert.equal(missingGuest.ok, false);
    if (!missingGuest.ok) assert.equal(missingGuest.error, "guest_required");

    const same = validateRsvpInput({
      primaryName: "Moustafa",
      primaryWhatsapp: "+971501111111",
      hasPlusOne: true,
      guestName: "Ghada",
      guestWhatsapp: "971501111111",
    });
    assert.equal(same.ok, false);
    if (!same.ok) assert.equal(same.error, "guest_same_as_primary");
  });

  it("accepts two distinct numbers", () => {
    const result = validateRsvpInput({
      primaryName: "Moustafa Ali",
      primaryWhatsapp: "971501234567",
      hasPlusOne: true,
      guestName: "Ghada Hassan",
      guestWhatsapp: "971509876543",
    });
    assert.deepEqual(result, {
      ok: true,
      value: {
        primaryName: "Moustafa Ali",
        primaryWhatsapp: "971501234567",
        hasPlusOne: true,
        guestName: "Ghada Hassan",
        guestWhatsapp: "971509876543",
      },
    });
  });

  it("rejects a missing choice", () => {
    const result = validateRsvpInput({ primaryName: "Moustafa", primaryWhatsapp: "971501234567" });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "invalid_body");
  });
});