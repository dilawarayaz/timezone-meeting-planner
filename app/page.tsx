"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ZONES,
  zoneLabel,
  Participant,
  DEFAULT_PARTICIPANTS,
  PRESETS,
  partsInZone,
  offsetLabel,
  formatTimeInZone,
  formatDateInZone,
  slotKind,
  hourForParticipant,
  bestSlots,
  slotVerdict,
  buildSummary,
  encodeShare,
  decodeShare,
  zonedTimeToUtc,
} from "../lib/timezones";

const STORAGE_KEY = "timezone-sync-state-v1";
const MAX_PARTICIPANTS = 8;

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function uid(): string {
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const HOUR_LABELS_24 = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const HOUR_LABELS_12 = Array.from({ length: 24 }, (_, h) => {
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}${h < 12 ? "a" : "p"}`;
});

export default function Home() {
  const [organizerZone, setOrganizerZone] = useState<string>(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi"
  );
  const [dateISO, setDateISO] = useState<string>(todayISO());
  const [hour, setHour] = useState<number>(15);
  const [minute, setMinute] = useState<number>(0);
  const [participants, setParticipants] = useState<Participant[]>(DEFAULT_PARTICIPANTS);
  const [hour12, setHour12] = useState<boolean>(true);
  const [meetingTitle, setMeetingTitle] = useState<string>("Team sync");
  const [copied, setCopied] = useState<string>("");
  const [loaded, setLoaded] = useState(false);

  // Load saved state / shared link once.
  useEffect(() => {
    try {
      const shared = decodeShare(window.location.search);
      if (shared && (shared.participants?.length || shared.dateISO)) {
        if (shared.dateISO) setDateISO(shared.dateISO);
        if (typeof shared.hour === "number") setHour(shared.hour);
        if (shared.participants?.length) setParticipants(shared.participants);
        setLoaded(true);
        return;
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.organizerZone) setOrganizerZone(s.organizerZone);
        if (s.dateISO) setDateISO(s.dateISO);
        if (typeof s.hour === "number") setHour(s.hour);
        if (typeof s.minute === "number") setMinute(s.minute);
        if (Array.isArray(s.participants) && s.participants.length) setParticipants(s.participants);
        if (typeof s.hour12 === "boolean") setHour12(s.hour12);
        if (typeof s.meetingTitle === "string") setMeetingTitle(s.meetingTitle);
      }
    } catch {
      /* ignore corrupt saved state */
    }
    setLoaded(true);
  }, []);

  // Persist.
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ organizerZone, dateISO, hour, minute, participants, hour12, meetingTitle })
      );
    } catch {
      /* storage full / unavailable — app still works */
    }
  }, [loaded, organizerZone, dateISO, hour, minute, participants, hour12, meetingTitle]);

  const meetingUtc = useMemo(
    () => zonedTimeToUtc(dateISO, hour, minute, organizerZone),
    [dateISO, hour, minute, organizerZone]
  );

  const baseDay = useMemo(() => {
    const d = new Date(meetingUtc);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }, [meetingUtc]);

  const slots = useMemo(
    () => bestSlots(baseDay, participants, 3),
    [baseDay, participants]
  );

  const summary = useMemo(
    () => buildSummary(meetingUtc, participants, hour12, meetingTitle),
    [meetingUtc, participants, hour12, meetingTitle]
  );

  function copyText(text: string, key: string) {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(key);
        setTimeout(() => setCopied(""), 2000);
      })
      .catch(() => {
        setCopied("copy-failed");
        setTimeout(() => setCopied(""), 2000);
      });
  }

  function updateParticipant(id: string, patch: Partial<Participant>) {
    setParticipants((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function removeParticipant(id: string) {
    setParticipants((ps) => (ps.length > 1 ? ps.filter((p) => p.id !== id) : ps));
  }

  function addParticipant() {
    if (participants.length >= MAX_PARTICIPANTS) return;
    setParticipants((ps) => [
      ...ps,
      { id: uid(), name: `Person ${ps.length + 1}`, zone: "Europe/Berlin", workStart: 9, workEnd: 17 },
    ]);
  }

  function applyPreset(i: number) {
    const preset = PRESETS[i];
    setParticipants(preset.participants.map((p) => ({ ...p, id: uid() })));
  }

  function useSlot(utcHour: number) {
    // Convert the UTC hour back into organizer-zone wall time.
    const d = new Date(baseDay);
    d.setUTCHours(utcHour, 0, 0, 0);
    const p = partsInZone(d, organizerZone);
    setHour(p.hour);
    setMinute(p.minute);
    const orgDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: organizerZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
    setDateISO(orgDate);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const shareUrl = useMemo(
    () =>
      typeof window === "undefined"
        ? ""
        : encodeShare(window.location.origin + window.location.pathname, dateISO, hour, participants),
    [dateISO, hour, participants]
  );

  const selectedUtcHour = meetingUtc.getUTCHours();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header */}
        <header className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Free · No sign-up · Nothing uploaded</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
            TimeZone Sync <span className="text-indigo-600">🌍</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-lg text-slate-600">
            Find a meeting time that works for everyone — across any time zones.
            Pick a time, add your people, and see instantly who is awake, at work, or asleep.
          </p>
        </header>

        {/* Meeting setup */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <h2 className="text-lg font-bold">1 · Your meeting</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Meeting title</span>
              <input
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Team sync"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Date (your time zone)</span>
              <input
                type="date"
                value={dateISO}
                onChange={(e) => e.target.value && setDateISO(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Your time zone</span>
              <select
                value={organizerZone}
                onChange={(e) => setOrganizerZone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {zoneLabel(z)}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <span className="text-sm font-medium text-slate-700">Time format</span>
              <div className="mt-1 flex overflow-hidden rounded-lg border border-slate-300">
                <button
                  onClick={() => setHour12(true)}
                  className={`flex-1 px-3 py-2 text-sm font-semibold ${hour12 ? "bg-indigo-600 text-white" : "bg-white"}`}
                >
                  12-hour
                </button>
                <button
                  onClick={() => setHour12(false)}
                  className={`flex-1 px-3 py-2 text-sm font-semibold ${!hour12 ? "bg-indigo-600 text-white" : "bg-white"}`}
                >
                  24-hour
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-700">Meeting time — your local time</span>
              <span className="text-2xl font-extrabold text-indigo-700">
                {formatTimeInZone(meetingUtc, organizerZone, hour12)}
                <span className="ml-2 text-sm font-medium text-slate-500">
                  {formatDateInZone(meetingUtc, organizerZone)} · {offsetLabel(meetingUtc, organizerZone)}
                </span>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={hour}
              onChange={(e) => setHour(parseInt(e.target.value, 10))}
              className="mt-2 w-full accent-indigo-600"
              aria-label="Meeting hour"
            />
            <div className="flex justify-between text-xs text-slate-500">
              {(hour12 ? HOUR_LABELS_12 : HOUR_LABELS_24).map((l, i) => (
                <span key={i} className={i === hour ? "font-bold text-indigo-700" : ""}>
                  {l}
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <label className="text-sm text-slate-600">
                Minutes:
                <select
                  value={minute}
                  onChange={(e) => setMinute(parseInt(e.target.value, 10))}
                  className="ml-2 rounded-lg border border-slate-300 px-2 py-1"
                >
                  {[0, 15, 30, 45].map((m) => (
                    <option key={m} value={m}>
                      :{String(m).padStart(2, "0")}
                    </option>
                  ))}
                </select>
              </label>
              <span className="text-sm text-slate-500">
                = {meetingUtc.toISOString().slice(11, 16)} UTC
              </span>
            </div>
          </div>
        </section>

        {/* Participants */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">2 · Who is joining? ({participants.length}/{MAX_PARTICIPANTS})</h2>
            <button
              onClick={addParticipant}
              disabled={participants.length >= MAX_PARTICIPANTS}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
            >
              + Add person
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="self-center text-sm text-slate-500">Quick presets:</span>
            {PRESETS.map((pr, i) => (
              <button
                key={pr.name}
                onClick={() => applyPreset(i)}
                className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                {pr.name}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {participants.map((p) => {
              const z = ZONES.find((x) => x.id === p.zone);
              return (
                <div key={p.id} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_1.4fr_1fr_auto] sm:items-end">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-500">Name</span>
                    <input
                      value={p.name}
                      onChange={(e) => updateParticipant(p.id, { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-500">City / time zone</span>
                    <select
                      value={p.zone}
                      onChange={(e) => updateParticipant(p.id, { zone: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      {ZONES.map((zz) => (
                        <option key={zz.id} value={zz.id}>
                          {zoneLabel(zz)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="text-xs font-medium text-slate-500">Working hours (local)</span>
                    <div className="mt-1 flex items-center gap-2">
                      <select
                        value={p.workStart}
                        onChange={(e) => updateParticipant(p.id, { workStart: parseInt(e.target.value, 10) })}
                        className="w-full rounded-lg border border-slate-300 px-2 py-2"
                        aria-label="Work starts"
                      >
                        {Array.from({ length: 24 }, (_, h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                      <span className="text-slate-400">–</span>
                      <select
                        value={p.workEnd}
                        onChange={(e) => updateParticipant(p.id, { workEnd: parseInt(e.target.value, 10) })}
                        className="w-full rounded-lg border border-slate-300 px-2 py-2"
                        aria-label="Work ends"
                      >
                        {Array.from({ length: 24 }, (_, h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={() => removeParticipant(p.id)}
                    disabled={participants.length <= 1}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 disabled:opacity-40"
                  >
                    Remove
                  </button>
                  <p className="text-xs text-slate-500 sm:col-span-4">
                    {p.name || "Person"} in {z ? z.city : p.zone} ({offsetLabel(meetingUtc, p.zone)}) —{" "}
                    {formatDateInZone(meetingUtc, p.zone)} {formatTimeInZone(meetingUtc, p.zone, hour12)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Local times result */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <h2 className="text-lg font-bold">3 · What time is it for everyone?</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {participants.map((p) => {
              const z = ZONES.find((x) => x.id === p.zone);
              const local = partsInZone(meetingUtc, p.zone);
              const kind = slotKind(local.hour, p.workStart, p.workEnd);
              const badge =
                kind === "work"
                  ? "bg-emerald-100 text-emerald-800"
                  : kind === "ok"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800";
              const label = kind === "work" ? "✓ Working hours" : kind === "ok" ? "Awake, off work" : "🌙 Asleep / night";
              return (
                <div key={p.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{p.name || "Person"}</p>
                      <p className="text-sm text-slate-500">
                        {z ? `${z.city}, ${z.country}` : p.zone} · {offsetLabel(meetingUtc, p.zone)}
                      </p>
                    </div>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${badge}`}>{label}</span>
                  </div>
                  <p className="mt-2 text-3xl font-extrabold text-indigo-700">
                    {formatTimeInZone(meetingUtc, p.zone, hour12)}
                  </p>
                  <p className="text-sm text-slate-500">{formatDateInZone(meetingUtc, p.zone)}</p>
                </div>
              );
            })}
          </div>

          {/* 24-hour grid */}
          <h3 className="mt-8 text-base font-bold">The whole day, at a glance (UTC hours)</h3>
          <p className="text-sm text-slate-500">
            Each cell is one hour of the meeting day. <span className="text-emerald-700 font-semibold">Green = working hours</span>,{" "}
            <span className="text-amber-700 font-semibold">yellow = awake</span>,{" "}
            <span className="text-rose-700 font-semibold">red = night</span>. The outlined column is your chosen time.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-center text-xs">
              <thead>
                <tr>
                  <th className="w-36 p-1 text-left">Person</th>
                  {Array.from({ length: 24 }, (_, h) => (
                    <th key={h} className={`p-1 font-semibold ${h === selectedUtcHour ? "text-indigo-700" : "text-slate-500"}`}>
                      {String(h).padStart(2, "0")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {participants.map((p) => (
                  <tr key={p.id}>
                    <td className="p-1 text-left font-semibold">{p.name || "Person"}</td>
                    {Array.from({ length: 24 }, (_, h) => {
                      const { hour: lh, dayShift } = hourForParticipant(baseDay, h, p.zone);
                      const kind = slotKind(lh, p.workStart, p.workEnd);
                      const bg =
                        kind === "work" ? "bg-emerald-500 text-white" : kind === "ok" ? "bg-amber-200 text-amber-900" : "bg-rose-200 text-rose-900";
                      return (
                        <td
                          key={h}
                          className={`rounded p-1 font-mono ${bg} ${h === selectedUtcHour ? "ring-2 ring-indigo-700 ring-inset" : ""}`}
                          title={`${p.name}: ${String(lh).padStart(2, "0")}:00 local${dayShift > 0 ? " (next day)" : dayShift < 0 ? " (previous day)" : ""}`}
                        >
                          {String(lh).padStart(2, "0")}
                          {dayShift !== 0 && <span className="block text-[9px] leading-none">{dayShift > 0 ? "+1d" : "−1d"}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Best slots */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <h2 className="text-lg font-bold">4 · Best times for this group</h2>
          <p className="text-sm text-slate-500">Ranked by how many people are inside their working hours.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {slots.map((s, i) => {
              const d = new Date(baseDay);
              d.setUTCHours(s.utcHour, 0, 0, 0);
              const inWork = participants.filter((p) => {
                const { hour: lh } = hourForParticipant(baseDay, s.utcHour, p.zone);
                return slotKind(lh, p.workStart, p.workEnd) === "work";
              });
              return (
                <div key={s.utcHour} className={`rounded-xl border-2 p-4 ${i === 0 ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}>
                  <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">
                    {i === 0 ? "★ Best option" : `Option ${i + 1}`}
                  </p>
                  <p className="mt-1 text-xl font-extrabold">
                    {formatTimeInZone(d, organizerZone, hour12)} <span className="text-sm font-medium text-slate-500">your time</span>
                  </p>
                  <p className="text-sm text-slate-600">{slotVerdict(s, participants.length)}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {s.workCount}/{participants.length} in working hours
                    {inWork.length > 0 && `: ${inWork.map((p) => p.name).join(", ")}`}
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-500">
                    {participants.map((p) => (
                      <p key={p.id}>
                        {p.name}: {formatTimeInZone(d, p.zone, hour12)}
                      </p>
                    ))}
                  </div>
                  <button
                    onClick={() => useSlot(s.utcHour)}
                    className="mt-3 w-full rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Use this time
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Share */}
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
          <h2 className="text-lg font-bold">5 · Share it</h2>
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-900 p-4 font-mono text-sm text-slate-100">{summary}</pre>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => copyText(summary, "summary")}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {copied === "summary" ? "✓ Copied!" : "Copy meeting summary"}
            </button>
            <button
              onClick={() => copyText(shareUrl, "link")}
              className="rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700"
            >
              {copied === "link" ? "✓ Copied!" : "Copy shareable link"}
            </button>
          </div>
          {copied === "copy-failed" && <p className="mt-2 text-sm text-red-600">Copy failed — select the text above and copy it manually.</p>}
          <p className="mt-3 text-xs text-slate-500">
            The shareable link encodes your date, time and participants in the URL — anyone opening it sees the same plan. No account, no server, no data stored anywhere except your own browser.
          </p>
        </section>

        <footer className="mt-8 text-center text-sm text-slate-500">
          <p>
            TimeZone Sync — built with Next.js, TypeScript &amp; Tailwind CSS. All conversions run in your browser using your device&apos;s
            time-zone data, so daylight saving is handled automatically. Your plan is saved only in this browser (localStorage).
          </p>
          <p className="mt-2">
            <a href="https://github.com/dilawarayaz/timezone-meeting-planner" className="font-semibold text-indigo-600 underline">
              View source on GitHub
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
