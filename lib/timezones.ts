// Time-zone data + core meeting-planner logic for TimeZone Sync.
// All math is done with Intl.DateTimeFormat so DST is handled by the
// browser's own ICU data — no hand-rolled offset tables to go stale.

export interface ZoneInfo {
  id: string; // IANA time zone
  city: string;
  country: string;
}

export const ZONES: ZoneInfo[] = [
  { id: "Pacific/Kiritimati", city: "Kiritimati", country: "Kiribati" },
  { id: "Pacific/Auckland", city: "Auckland", country: "New Zealand" },
  { id: "Pacific/Fiji", city: "Suva", country: "Fiji" },
  { id: "Australia/Sydney", city: "Sydney", country: "Australia" },
  { id: "Australia/Melbourne", city: "Melbourne", country: "Australia" },
  { id: "Australia/Perth", city: "Perth", country: "Australia" },
  { id: "Asia/Tokyo", city: "Tokyo", country: "Japan" },
  { id: "Asia/Seoul", city: "Seoul", country: "South Korea" },
  { id: "Asia/Shanghai", city: "Shanghai", country: "China" },
  { id: "Asia/Singapore", city: "Singapore", country: "Singapore" },
  { id: "Asia/Hong_Kong", city: "Hong Kong", country: "China" },
  { id: "Asia/Bangkok", city: "Bangkok", country: "Thailand" },
  { id: "Asia/Jakarta", city: "Jakarta", country: "Indonesia" },
  { id: "Asia/Kolkata", city: "Mumbai / Delhi", country: "India" },
  { id: "Asia/Karachi", city: "Karachi", country: "Pakistan" },
  { id: "Asia/Dhaka", city: "Dhaka", country: "Bangladesh" },
  { id: "Asia/Kathmandu", city: "Kathmandu", country: "Nepal" },
  { id: "Asia/Tashkent", city: "Tashkent", country: "Uzbekistan" },
  { id: "Asia/Dubai", city: "Dubai", country: "UAE" },
  { id: "Asia/Riyadh", city: "Riyadh", country: "Saudi Arabia" },
  { id: "Asia/Tehran", city: "Tehran", country: "Iran" },
  { id: "Asia/Baghdad", city: "Baghdad", country: "Iraq" },
  { id: "Europe/Istanbul", city: "Istanbul", country: "Türkiye" },
  { id: "Europe/Moscow", city: "Moscow", country: "Russia" },
  { id: "Africa/Cairo", city: "Cairo", country: "Egypt" },
  { id: "Africa/Lagos", city: "Lagos", country: "Nigeria" },
  { id: "Africa/Johannesburg", city: "Johannesburg", country: "South Africa" },
  { id: "Europe/Athens", city: "Athens", country: "Greece" },
  { id: "Europe/Berlin", city: "Berlin", country: "Germany" },
  { id: "Europe/Paris", city: "Paris", country: "France" },
  { id: "Europe/Amsterdam", city: "Amsterdam", country: "Netherlands" },
  { id: "Europe/Madrid", city: "Madrid", country: "Spain" },
  { id: "Europe/London", city: "London", country: "United Kingdom" },
  { id: "Europe/Dublin", city: "Dublin", country: "Ireland" },
  { id: "Atlantic/Reykjavik", city: "Reykjavik", country: "Iceland" },
  { id: "Atlantic/Azores", city: "Azores", country: "Portugal" },
  { id: "America/Sao_Paulo", city: "São Paulo", country: "Brazil" },
  { id: "America/Santiago", city: "Santiago", country: "Chile" },
  { id: "America/Bogota", city: "Bogotá", country: "Colombia" },
  { id: "America/New_York", city: "New York", country: "USA (Eastern)" },
  { id: "America/Chicago", city: "Chicago", country: "USA (Central)" },
  { id: "America/Denver", city: "Denver", country: "USA (Mountain)" },
  { id: "America/Los_Angeles", city: "Los Angeles", country: "USA (Pacific)" },
  { id: "America/Anchorage", city: "Anchorage", country: "USA (Alaska)" },
  { id: "Pacific/Honolulu", city: "Honolulu", country: "USA (Hawaii)" },
  { id: "America/Mexico_City", city: "Mexico City", country: "Mexico" },
  { id: "America/Toronto", city: "Toronto", country: "Canada" },
  { id: "America/Vancouver", city: "Vancouver", country: "Canada" },
];

export function zoneLabel(z: ZoneInfo): string {
  return `${z.city} — ${z.country}`;
}

export interface Participant {
  id: string;
  name: string;
  zone: string; // IANA id
  workStart: number; // local hour, 0–23
  workEnd: number; // local hour, 0–23 (exclusive-ish)
}

export const DEFAULT_PARTICIPANTS: Participant[] = [
  { id: "p1", name: "You", zone: "Asia/Karachi", workStart: 9, workEnd: 18 },
  { id: "p2", name: "Teammate", zone: "Europe/London", workStart: 9, workEnd: 17 },
  { id: "p3", name: "Client", zone: "America/New_York", workStart: 9, workEnd: 17 },
];

export const PRESETS: { name: string; participants: Participant[] }[] = [
  {
    name: "Pakistan + UK + US East",
    participants: [
      { id: "p1", name: "Karachi", zone: "Asia/Karachi", workStart: 9, workEnd: 18 },
      { id: "p2", name: "London", zone: "Europe/London", workStart: 9, workEnd: 17 },
      { id: "p3", name: "New York", zone: "America/New_York", workStart: 9, workEnd: 17 },
    ],
  },
  {
    name: "US West + US East + Europe",
    participants: [
      { id: "p1", name: "Los Angeles", zone: "America/Los_Angeles", workStart: 9, workEnd: 17 },
      { id: "p2", name: "New York", zone: "America/New_York", workStart: 9, workEnd: 17 },
      { id: "p3", name: "Berlin", zone: "Europe/Berlin", workStart: 9, workEnd: 17 },
    ],
  },
  {
    name: "Asia-Pacific team",
    participants: [
      { id: "p1", name: "Sydney", zone: "Australia/Sydney", workStart: 9, workEnd: 17 },
      { id: "p2", name: "Tokyo", zone: "Asia/Tokyo", workStart: 9, workEnd: 17 },
      { id: "p3", name: "Singapore", zone: "Asia/Singapore", workStart: 9, workEnd: 17 },
      { id: "p4", name: "Mumbai", zone: "Asia/Kolkata", workStart: 9, workEnd: 18 },
    ],
  },
  {
    name: "Global (4 continents)",
    participants: [
      { id: "p1", name: "Karachi", zone: "Asia/Karachi", workStart: 9, workEnd: 18 },
      { id: "p2", name: "London", zone: "Europe/London", workStart: 9, workEnd: 17 },
      { id: "p3", name: "New York", zone: "America/New_York", workStart: 9, workEnd: 17 },
      { id: "p4", name: "Sydney", zone: "Australia/Sydney", workStart: 9, workEnd: 17 },
    ],
  },
];

/** Convert a wall-clock time in a zone ("2026-12-07", 15:00, "Asia/Karachi")
 *  into the matching UTC instant. Iterates to converge across DST edges. */
export function zonedTimeToUtc(dateISO: string, hour: number, minute: number, timeZone: string): Date {
  const [y, m, d] = dateISO.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d, hour, minute);
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(new Date(guess));
    const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "0";
    const wallAsUTC = Date.UTC(
      parseInt(get("year"), 10),
      parseInt(get("month"), 10) - 1,
      parseInt(get("day"), 10),
      parseInt(get("hour"), 10) % 24,
      parseInt(get("minute"), 10)
    );
    const diff = target - wallAsUTC;
    if (diff === 0) break;
    guess += diff;
  }
  return new Date(guess);
}

/** Hour (0–23) and weekday of `date` in the given IANA zone. */
export function partsInZone(date: Date, timeZone: string): { hour: number; minute: number; weekday: number; day: number } {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    day: "numeric",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(date);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return {
    hour: parseInt(get("hour"), 10) % 24,
    minute: parseInt(get("minute"), 10),
    weekday: wd,
    day: parseInt(get("day"), 10),
  };
}

/** Short GMT offset label, e.g. "GMT+5" / "GMT-4". */
export function offsetLabel(date: Date, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "shortOffset",
    hour: "numeric",
    hourCycle: "h23",
  });
  const p = fmt.formatToParts(date).find((x) => x.type === "timeZoneName");
  return p?.value ?? "";
}

/** Format a Date in a zone as "3:00 PM" (12h) or "15:00" (24h). */
export function formatTimeInZone(date: Date, timeZone: string, hour12: boolean): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12,
  }).format(date);
}

/** "Mon, 7 Dec" in a zone. */
export function formatDateInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

export type SlotKind = "work" | "ok" | "night";

export function slotKind(hour: number, workStart: number, workEnd: number): SlotKind {
  if (hour >= workStart && hour < workEnd) return "work";
  if (hour >= 7 && hour < 23) return "ok";
  return "night";
}

/** Local hour of a participant when the meeting is at UTC hour `h` on `baseDay`. */
export function hourForParticipant(baseDay: Date, utcHour: number, zone: string): { hour: number; dayShift: number } {
  const d = new Date(baseDay);
  d.setUTCHours(utcHour, 0, 0, 0);
  const p = partsInZone(d, zone);
  const baseDayNum = baseDay.getUTCDate();
  const dayShift = p.day - baseDayNum;
  return { hour: p.hour, dayShift };
}

export interface BestSlot {
  utcHour: number;
  score: number; // how many participants are inside working hours
  workCount: number;
  okCount: number;
}

/** Rank the 24 UTC hours by how many participants are in working hours. */
export function bestSlots(baseDay: Date, participants: Participant[], top = 3): BestSlot[] {
  const scored: BestSlot[] = [];
  for (let h = 0; h < 24; h++) {
    let work = 0;
    let ok = 0;
    for (const p of participants) {
      const { hour } = hourForParticipant(baseDay, h, p.zone);
      const k = slotKind(hour, p.workStart, p.workEnd);
      if (k === "work") work++;
      else if (k === "ok") ok++;
    }
    scored.push({ utcHour: h, score: work * 10 + ok, workCount: work, okCount: ok });
  }
  scored.sort((a, b) => b.score - a.score || a.utcHour - b.utcHour);
  return scored.slice(0, top);
}

/** "9:00 AM – 10:00 AM" style range for a 1-hour slot starting at a UTC hour. */
export function slotRangeLabel(baseDay: Date, utcHour: number, zone: string, hour12: boolean): string {
  const start = new Date(baseDay);
  start.setUTCHours(utcHour, 0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return `${formatTimeInZone(start, zone, hour12)} – ${formatTimeInZone(end, zone, hour12)}`;
}

/** Plain-English verdict for a slot. */
export function slotVerdict(s: BestSlot, total: number): string {
  if (s.workCount === total) return "Perfect — everyone is in working hours";
  if (s.workCount >= Math.ceil(total * 0.75)) return "Great — almost everyone is in working hours";
  if (s.workCount >= Math.ceil(total / 2)) return "Workable — most people are in working hours";
  if (s.workCount > 0) return "Tricky — only some people are in working hours";
  return "Avoid — nobody is in working hours";
}

/** Build the copy-paste meeting summary. */
export function buildSummary(
  meetingUtc: Date,
  participants: Participant[],
  hour12: boolean,
  title: string
): string {
  const lines: string[] = [];
  lines.push(title ? `📅 ${title}` : "📅 Meeting time");
  for (const p of participants) {
    const z = ZONES.find((x) => x.id === p.zone);
    const city = z ? z.city : p.zone;
    lines.push(
      `• ${p.name} (${city}, ${offsetLabel(meetingUtc, p.zone)}): ${formatDateInZone(meetingUtc, p.zone)} ${formatTimeInZone(meetingUtc, p.zone, hour12)}`
    );
  }
  lines.push(`Made with TimeZone Sync — find a time that works for everyone.`);
  return lines.join("\n");
}

/** Encode the planner state into a shareable URL (query params, no server). */
export function encodeShare(base: string, dateISO: string, hour: number, participants: Participant[]): string {
  const params = new URLSearchParams();
  params.set("d", dateISO);
  params.set("h", String(hour));
  params.set(
    "p",
    participants.map((p) => `${encodeURIComponent(p.name)}@${p.zone}:${p.workStart}-${p.workEnd}`).join(",")
  );
  return `${base}?${params.toString()}`;
}

export function decodeShare(search: string): {
  dateISO?: string;
  hour?: number;
  participants?: Participant[];
} | null {
  try {
    const params = new URLSearchParams(search);
    const d = params.get("d") ?? undefined;
    const h = params.get("h");
    const pRaw = params.get("p");
    let participants: Participant[] | undefined;
    if (pRaw) {
      participants = pRaw.split(",").map((chunk, i) => {
        const [namePart, rest] = chunk.split("@");
        const [zone, hours] = (rest ?? "").split(":");
        const [ws, we] = (hours ?? "9-17").split("-").map(Number);
        return {
          id: `p${i + 1}-${Date.now()}`,
          name: decodeURIComponent(namePart || "Person"),
          zone: zone || "Europe/London",
          workStart: Number.isFinite(ws) ? ws : 9,
          workEnd: Number.isFinite(we) ? we : 17,
        };
      });
    }
    return { dateISO: d, hour: h ? parseInt(h, 10) : undefined, participants };
  } catch {
    return null;
  }
}
