import type { ContactAccountRecord, GuestStats, RsvpRecord } from "../types/rsvp";

export function summarize(rsvps: RsvpRecord[]): GuestStats {
  return {
    invitedAccounts: rsvps.length,
    confirmedAttendees: rsvps.reduce((sum, row) => sum + row.totalAttendees, 0),
    bringingGuest: rsvps.filter((row) => row.hasPlusOne).length,
    attendingAlone: rsvps.filter((row) => !row.hasPlusOne).length,
  };
}

export function accountsMatchRsvps(rsvps: RsvpRecord[], accounts: ContactAccountRecord[]) {
  const expected: string[] = [];

  for (const rsvp of rsvps) {
    expected.push(`${rsvp.id}|Primary|${rsvp.primaryWhatsapp}|${rsvp.primaryName}|`);
    if (rsvp.hasPlusOne && rsvp.guestWhatsapp) {
      expected.push(
        `${rsvp.id}|Additional Guest|${rsvp.guestWhatsapp}|${rsvp.guestName ?? ""}|${rsvp.primaryWhatsapp}`,
      );
    }
  }

  const actual = accounts.map(
    (account) =>
      `${account.submissionId}|${account.accountType}|${account.username}|${account.fullName}|${account.associatedPrimary ?? ""}`,
  );

  if (expected.length !== actual.length) return false;

  const left = [...expected].sort();
  const right = [...actual].sort();
  return left.every((value, index) => value === right[index]);
}