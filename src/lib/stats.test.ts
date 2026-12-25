import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accountsMatchRsvps, summarize } from "./stats.ts";
import type { ContactAccountRecord, RsvpRecord } from "../types/rsvp.ts";

const alone: RsvpRecord = {
  id: "RSVP-0000000001",
  primaryName: "Ghada",
  primaryWhatsapp: "971509998877",
  primaryWhatsappUrl: "https://wa.me/971509998877",
  guestName: null,
  guestWhatsapp: null,
  guestWhatsappUrl: null,
  hasPlusOne: false,
  totalAttendees: 1,
  submittedAt: "2027-01-21 10:00",
};

const pair: RsvpRecord = {
  id: "RSVP-0000000002",
  primaryName: "Moustafa",
  primaryWhatsapp: "971501234567",
  primaryWhatsappUrl: "https://wa.me/971501234567",
  guestName: "Guest One",
  guestWhatsapp: "971509876543",
  guestWhatsappUrl: "https://wa.me/971509876543",
  hasPlusOne: true,
  totalAttendees: 2,
  submittedAt: "2027-01-20 18:04",
};

describe("summarize", () => {
  it("counts people from the stored attendance totals", () => {
    assert.deepEqual(summarize([pair, alone]), {
      invitedAccounts: 2,
      confirmedAttendees: 3,
      bringingGuest: 1,
      attendingAlone: 1,
    });
  });
});

describe("accountsMatchRsvps", () => {
  it("matches a primary row and a separate guest row", () => {
    const accounts: ContactAccountRecord[] = [
      {
        username: "971501234567",
        fullName: "Moustafa",
        profileUrl: "https://wa.me/971501234567",
        accountType: "Primary",
        associatedPrimary: null,
        submissionId: pair.id,
      },
      {
        username: "971509876543",
        fullName: "Guest One",
        profileUrl: "https://wa.me/971509876543",
        accountType: "Additional Guest",
        associatedPrimary: "971501234567",
        submissionId: pair.id,
      },
      {
        username: "971509998877",
        fullName: "Ghada",
        profileUrl: "https://wa.me/971509998877",
        accountType: "Primary",
        associatedPrimary: null,
        submissionId: alone.id,
      },
    ];
    assert.equal(accountsMatchRsvps([pair, alone], accounts), true);
  });

  it("flags a missing guest account", () => {
    assert.equal(
      accountsMatchRsvps([pair], [
        {
          username: "971501234567",
          fullName: "Moustafa",
          profileUrl: "https://wa.me/971501234567",
          accountType: "Primary",
          associatedPrimary: null,
          submissionId: pair.id,
        },
      ]),
      false,
    );
  });
});