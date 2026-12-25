import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, Ms_Madi } from "next/font/google";
import { eventConfig, formatEventDate } from "@/config/event";
import "./globals.css";

function metadataBaseUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return new URL(explicit.endsWith("/") ? explicit : `${explicit}/`);
  }
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    return new URL(`https://${vercel}/`);
  }
  return new URL("http://localhost:3000/");
}

const coupleLabel = `${eventConfig.couple.first} & ${eventConfig.couple.second}`;
const ogImageAlt = `${coupleLabel} — ${eventConfig.eventType}`;
const { full: dateFull } = formatEventDate();

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

const body = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const script = Ms_Madi({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: metadataBaseUrl(),
  title: {
    default: `${coupleLabel} · ${eventConfig.eventType}`,
    template: `%s · ${coupleLabel}`,
  },
  description: `You are invited to celebrate the engagement of Moustafa and Ghada on ${dateFull}.`,
  applicationName: coupleLabel,
  openGraph: {
    title: `${coupleLabel} · ${eventConfig.eventType}`,
    description: dateFull,
    type: "website",
    images: [
      {
        url: eventConfig.invitationArtSrc,
        alt: ogImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${coupleLabel} · ${eventConfig.eventType}`,
    description: dateFull,
    images: [eventConfig.invitationArtSrc],
  },
};

export const viewport: Viewport = {
  themeColor: "#FFF0F5",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${script.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}