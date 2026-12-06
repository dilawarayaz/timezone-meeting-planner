# TimeZone Sync — Find a Meeting Time That Works for Everyone 🌍

**Live demo:** https://timezone-meeting-planner-dilawars-projects-825d5766.vercel.app/

Remote teams live in different time zones — and "let's meet at 3" means a different
hour for everyone. **TimeZone Sync** is a free, no-sign-up meeting planner that shows
instantly what time your meeting is for every person, who is in working hours, who is
asleep, and the best slots for the whole group.

## What it does

- **Instant conversion** — pick a date + time in your time zone and see everyone's
  local time at once (12h / 24h toggle), with the correct GMT offset for each city.
- **Working-hours status** — every person is tagged *Working hours*, *Awake, off work*,
  or *Asleep / night* based on their own working hours (customisable per person).
- **24-hour day grid** — the whole meeting day at a glance: one row per person, one
  column per hour, colour-coded green / yellow / red, with `+1d` / `−1d` markers when
  a local time falls on the next or previous day.
- **Best-slot finder** — ranks all 24 hours by how many people are inside their
  working hours and shows the top 3 options with a plain-English verdict
  ("Perfect — everyone is in working hours", "Workable…", "Avoid…"). One click
  applies a suggested slot.
- **Up to 8 people, 48 cities** — from Karachi and Mumbai to London, New York,
  Sydney and Honolulu. Quick presets: Pakistan + UK + US East, US West + US East +
  Europe, Asia-Pacific team, Global (4 continents).
- **Shareable link** — the date, time and participants are encoded in the URL, so
  anyone opening the link sees the same plan. Plus a copy-paste meeting summary
  ("Karachi 3:00 PM · London 10:00 AM · New York 5:00 AM").
- **DST handled automatically** — all conversions use your browser's own time-zone
  data (`Intl.DateTimeFormat`), so daylight saving is always correct.
- **Private by design** — 100% client-side. Your plan is saved only in your own
  browser (localStorage). Nothing is uploaded anywhere.

## Tech stack

- **Next.js 14** (App Router) + **React 18**
- **TypeScript**
- **Tailwind CSS**
- No backend, no database, no API keys — runs entirely in the browser.

## Run it locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

```bash
npm run build && npm start   # production build
```

## How the time math works

A wall-clock time in your zone is converted to a UTC instant (`zonedTimeToUtc` in
`lib/timezones.ts`, converging across DST edges), and every other zone's local time
is derived from that instant with `Intl.DateTimeFormat`. The best-slot ranking scores
each UTC hour: +10 per person in working hours, +1 per person awake. Unit-tested
against known conversions (e.g. 15:00 Karachi = 10:00 UTC = 05:00 New York in winter,
06:00 in summer) — see the checks in the project history.

## License

MIT — free to use and adapt.
