import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TimeZone Sync — Find a Meeting Time That Works for Everyone",
  description:
    "Free time-zone meeting planner: pick a time, add people in any city, and instantly see everyone's local time, who is in working hours, and the best meeting slots — with a 24-hour day grid and a shareable link. No sign-up, 100% client-side.",
  keywords: [
    "time zone meeting planner",
    "meeting time converter",
    "timezone converter",
    "find meeting time across time zones",
    "world clock meeting planner",
    "remote team meeting scheduler",
    "best time to meet",
  ],
  openGraph: {
    title: "TimeZone Sync — Find a Meeting Time That Works for Everyone",
    description:
      "Pick a time, add people in any city, and see everyone's local time, working-hours status and the best slots — with a shareable link. Free, no sign-up.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
