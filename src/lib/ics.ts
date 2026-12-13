import type { CalEvent } from "@/components/calendar/events";

/*
 * iCalendar (.ics) files for the calendar: one event ("Zum Kalender hinzufügen") or all of them as a
 * subscription feed (Apple Kalender, Google, Outlook pick up new events by themselves).
 * Times are local Zurich time; events without a time are all-day.
 */

/** stable id per event, used in links and as part of the UID */
export function eventId(e: CalEvent) {
  const slug = e.title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${e.date}-${slug}`;
}

/** how long an event lasts, in minutes, when it has a start time */
const DURATION: Record<CalEvent["kind"], number> = { ride: 180, event: 120, deadline: 15, delivery: 60 };

const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** lines may be at most 75 bytes; longer ones continue on the next line after a space */
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let len = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (len + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      len = 0;
    }
    cur += ch;
    len += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const ymd = (date: string) => date.replaceAll("-", "");

function addMinutes(date: string, time: string, minutes: number) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, h, min + minutes)); // plain arithmetic on local wall time
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}T${p(t.getUTCHours())}${p(t.getUTCMinutes())}00`;
}

function nextDay(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return t.toISOString().slice(0, 10).replaceAll("-", "");
}

// Central European time with daylight saving (rules since 1996)
const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Zurich",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

function vevent(e: CalEvent, origin: string, stamp: string) {
  const lines = ["BEGIN:VEVENT", `UID:${eventId(e)}@nosocycling`, `DTSTAMP:${stamp}`];
  if (e.time) {
    lines.push(`DTSTART;TZID=Europe/Zurich:${addMinutes(e.date, e.time, 0)}`);
    lines.push(`DTEND;TZID=Europe/Zurich:${addMinutes(e.date, e.time, DURATION[e.kind])}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${nextDay(e.date)}`);
  }
  lines.push(`SUMMARY:${escape(`NOSO · ${e.title}`)}`);
  if (e.place) lines.push(`LOCATION:${escape(e.place.replace(/^Treff:\s*/, ""))}`);
  const desc = [e.note, e.strava ? `Route auf Strava: ${e.strava}` : "", e.link ? `${e.link.label}: ${origin}${e.link.href}` : ""]
    .filter(Boolean)
    .join("\n\n");
  if (desc) lines.push(`DESCRIPTION:${escape(desc)}`);
  const url = e.strava ?? (e.link ? `${origin}${e.link.href}` : null);
  if (url) lines.push(`URL:${url}`);
  lines.push("END:VEVENT");
  return lines;
}

/** a complete .ics file with the given events */
export function buildIcs(events: CalEvent[], origin: string, name = "NOSO Cycling") {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOSO Cycling//Kalender//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(name)}`,
    "X-WR-TIMEZONE:Europe/Zurich",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
    ...VTIMEZONE,
    ...events.flatMap((e) => vevent(e, origin, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
