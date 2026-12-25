export const eventConfig = {
  couple: {
    first: "Moustafa",
    second: "Ghada",
  },
  eventType: "Engagement Celebration",
  occasion: "Engagement Party",
  arabicLabel: "خطوبة",
  dateIso: "2027-01-31",
  /** Surprise venue — shared with guests before the day. */
  locationNote: "It's a surprise, we will share it with you before the day",
  mapsUrl: "" as string,
  setMenuLabel: "Set Menu: 200 AED per person",
  musicSrc: "/audio/Coldplay%20-%20Yellow.mp3",
  musicVolume: 0.34,
  invitationArtSrc: "/images/main.jpeg",
  timeLabel: "8:30 PM",
  coverMessage: [
    "You are invited",
    "to celebrate a love",
    "written in golden light.",
  ],
  announcement: {
    lead: "With joy, we invite you to celebrate the engagement of",
    body: [
      "Join us for an evening of love, laughter, and new beginnings.",
      "Your presence would mean the world to us.",
    ],
  },
  closing: {
    line: "We cannot wait to celebrate with you.",
    signoff: "With love,",
    name: "Moustafa & Ghada",
  },
} as const;

export function formatEventDate(iso = eventConfig.dateIso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    throw new Error("Invalid event date");
  }

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const full = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const weekday = full.split(",")[0] ?? "";
  const short = full.slice(weekday.length + 2);

  return { full, short, weekday };
}