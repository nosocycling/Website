/**
 * Dummy dates for the chalkboard calendar (ChalkCalendar), until they come from the database
 * (rides: getUpcomingRides in lib/community has the same fields).
 */

export type EventKind = "ride" | "event" | "deadline" | "delivery";

export type CalEvent = {
  date: string; // YYYY-MM-DD, local (Zurich)
  time?: string; // HH:MM
  kind: EventKind;
  title: string;
  place?: string;
  note?: string;
  link?: { href: string; label: string };
  /** Strava-Link zur Route bzw. zum Club-Event (bei Rides) */
  strava?: string;
};

/** PLATZHALTER: echten Strava-Club- oder Routen-Link pro Ride eintragen */
const STRAVA_PLACEHOLDER = "https://www.strava.com/";

export const KIND_LABEL: Record<EventKind, string> = {
  ride: "Group Ride",
  event: "Event",
  deadline: "Deadline",
  delivery: "Lieferung",
};

const RIDE = { kind: "ride" as const, title: "Sonntags-Ride", time: "07:15", place: "Treff: Brunnen beim Bahnhof", strava: STRAVA_PLACEHOLDER };

export const EVENTS: CalEvent[] = [
  // December 2026
  { ...RIDE, date: "2026-12-13", note: "65 km, ruhiges Tempo. Danach Kaffee." },
  { date: "2026-12-19", time: "14:00", kind: "event", title: "Glühwein-Ride", place: "Treff: Café Sternen", note: "Kurze Runde, langer Halt. Lichter mitnehmen." },
  { ...RIDE, date: "2026-12-27", note: "Die Weihnachtsguetzli wieder wegfahren. 50 km." },
  { date: "2026-12-31", time: "10:00", kind: "event", title: "Silvester-Runde", place: "Treff: Brunnen beim Bahnhof", note: "Die letzte Runde des Jahres. 40 km, für alle." },

  // January 2027
  { ...RIDE, date: "2027-01-10", note: "Winterrunde, 55 km. Schutzbleche sind gern gesehen." },
  { date: "2027-01-15", kind: "event", title: "Kit Builder offen", note: "Ab heute kannst du dein Drop 01 Kit zusammenstellen.", link: { href: "/members/kit-builder", label: "Zum Kit Builder" } },
  { date: "2027-01-21", time: "19:00", kind: "event", title: "Kit-Abend", place: "Werkstatt, Hinterhof 3", note: "Stoffe anfassen, Grössen probieren, Bier trinken." },
  { ...RIDE, date: "2027-01-24", note: "65 km, ruhiges Tempo." },

  // February 2027
  { ...RIDE, date: "2027-02-07", note: "70 km mit einem kleinen Hügel." },
  { date: "2027-02-15", time: "23:59", kind: "deadline", title: "Bestellschluss Drop 01", note: "Bis Mitternacht bestellen. Danach wird produziert.", link: { href: "/members/kit-builder", label: "Jetzt bestellen" } },
  { ...RIDE, date: "2027-02-21", note: "65 km, ruhiges Tempo." },
  { date: "2027-02-24", time: "19:30", kind: "event", title: "Rollentraining", place: "Werkstatt, Hinterhof 3", note: "Zusammen schwitzen statt allein. Rolle mitbringen." },

  // March 2027
  { ...RIDE, date: "2027-03-07", note: "75 km. Die Tage werden länger." },
  { date: "2027-03-14", time: "09:00", kind: "event", title: "Saisonstart-Ride", place: "Treff: Brunnen beim Bahnhof", note: "Die grosse Runde zum Start: 90 km, zwei Gruppen." },
  { ...RIDE, date: "2027-03-21", note: "70 km, ruhiges Tempo." },
  { ...RIDE, date: "2027-03-28", note: "80 km, mit Kaffeehalt am See." },

  // April 2027
  { ...RIDE, date: "2027-04-04", note: "Oster-Ride, 70 km." },
  { date: "2027-04-15", kind: "delivery", title: "Trikots kommen an", note: "Drop 01 ist da. Wir sortieren und melden uns." },
  { date: "2027-04-18", time: "10:00", kind: "event", title: "Kit-Übergabe & Kaffee", place: "Werkstatt, Hinterhof 3", note: "Dein Kit abholen, anziehen, gleich mitfahren." },
  { ...RIDE, date: "2027-04-25", note: "Die erste Runde im neuen Kit. 80 km." },

  // May 2027
  { ...RIDE, date: "2027-05-02", note: "85 km, ruhiges Tempo." },
  { date: "2027-05-06", time: "07:00", kind: "event", title: "Auffahrt: Klausenpass", place: "Treff: Brunnen beim Bahnhof", note: "Der Pass des Jahres. 140 km, Besenwagen fährt mit." },
  { ...RIDE, date: "2027-05-16", note: "80 km." },
  { ...RIDE, date: "2027-05-30", note: "90 km mit Glace-Stopp." },

  // June 2027
  { ...RIDE, date: "2027-06-06", note: "85 km." },
  { date: "2027-06-12", time: "23:59", kind: "deadline", title: "Bestellschluss Drop 02", note: "Das Sommer-Kit. Bis Mitternacht bestellen.", link: { href: "/members/kit-builder", label: "Jetzt bestellen" } },
  { date: "2027-06-19", time: "20:00", kind: "event", title: "Sommernacht-Ride", place: "Treff: Café Sternen", note: "In den Sonnenuntergang und zurück. Licht mitnehmen." },
  { ...RIDE, date: "2027-06-27", note: "90 km, ruhiges Tempo." },
];

export type MonthKey = string; // "2027-02"
export const monthKey = (date: string): MonthKey => date.slice(0, 7);

/** every month from the first to the last event, with how many things happen in it */
export function monthsWithCounts(events: CalEvent[]) {
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  if (!sorted.length) return [];
  let [y, m] = sorted[0].date.split("-").map(Number);
  const [ly, lm] = sorted[sorted.length - 1].date.split("-").map(Number);
  const out: { key: MonthKey; year: number; month: number; count: number }[] = [];
  while (y < ly || (y === ly && m <= lm)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push({ key, year: y, month: m, count: events.filter((e) => monthKey(e.date) === key).length });
    if (++m > 12) { m = 1; y++; }
  }
  return out;
}

export const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
export const MONTHS_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
export const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** the local calendar date of today, YYYY-MM-DD */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "So, 13.12." */
export function shortDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const wd = WEEKDAYS[(new Date(y, m - 1, d).getDay() + 6) % 7];
  return `${wd}, ${d}.${m}.`;
}

/** "Sonntag, 13. Dezember 2026" */
export function longDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const wd = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"][new Date(y, m - 1, d).getDay()];
  return `${wd}, ${d}. ${MONTHS[m - 1]} ${y}`;
}
