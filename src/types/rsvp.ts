export type RsvpRecord = {
  id: string;
  primaryName: string;
  primaryWhatsapp: string;
  primaryWhatsappUrl: string | null;
  guestName: string | null;
  guestWhatsapp: string | null;
  guestWhatsappUrl: string | null;
  hasPlusOne: boolean;
  totalAttendees: number;
  submittedAt: string;
};

export type ContactAccountRecord = {
  username: string;
  fullName: string;
  profileUrl: string;
  accountType: string;
  associatedPrimary: string | null;
  submissionId: string;
};

export type RsvpInput = {
  primaryName: string;
  primaryWhatsapp: string;
  hasPlusOne: boolean;
  guestName: string | null;
  guestWhatsapp: string | null;
};

export type GuestBook = {
  rsvps: RsvpRecord[];
  accounts: ContactAccountRecord[];
};

export type GuestStats = {
  invitedAccounts: number;
  confirmedAttendees: number;
  bringingGuest: number;
  attendingAlone: number;
};