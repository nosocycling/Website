"use client";

import { useSyncExternalStore } from "react";
import { EVENTS } from "@/components/calendar/events";

/*
 * Date of the next group ride for the join section, taken from the calendar (components/calendar/events.ts),
 * so it always matches what the calendar shows. "Now" is only known in the browser: the server renders the
 * first ride in the list, the browser then picks the next one that has not started yet.
 */

const WEEKDAY = ["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunschtig", "Fritig", "Samschtig"];
const MONTH = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "Auguscht", "September", "Oktober", "November", "Dezember"];

const rides = EVENTS.filter((e) => e.kind === "ride").sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));

/** "YYYY-MM-DDTHH:MM" of right now, local time */
function nowKey() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** "Sunntig, 20. Dezember" */
function format(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${WEEKDAY[new Date(y, m - 1, d).getDay()]}, ${d}. ${MONTH[m - 1]}`;
}

const noop = () => () => {};

export function NextRideDate() {
  const now = useSyncExternalStore(noop, nowKey, () => null);
  const next = now ? rides.find((r) => `${r.date}T${r.time ?? "23:59"}` > now) : rides[0];
  return <>{next ? format(next.date) : "bald"}</>;
}
