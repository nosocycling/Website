"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { EVENTS, KIND_LABEL, MONTHS, todayISO, type CalEvent, type EventKind } from "./events";
import { eventId } from "@/lib/ics";

/*
 * The calendar section on the home page, in the style of an editorial event list: the month as a big
 * heading, then one row per date with day and date, a photo and the title. Filter chips on top.
 * Tap a row for the details, "Zum Kalender" (.ics) and the route on Strava.
 * PLATZHALTER: one photo per kind (public/calendar/<kind>-320/-640.webp) until there are photos per date.
 */

const FIRST = 6; // dates shown before "Alle Termine"
const WEEKDAY = ["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunschtig", "Fritig", "Samschtig"];

const PHOTO: Record<EventKind, { src: string; alt: string }> = {
  ride: { src: "/calendar/ride", alt: "Gruppe auf dem Velo im Abendlicht" },
  event: { src: "/calendar/social", alt: "Drei Fahrer plaudern mit ihren Velos" },
  deadline: { src: "/calendar/deadline", alt: "NOSO Etikette im Trikot" },
  delivery: { src: "/calendar/delivery", alt: "NOSO Etikette im Trikot" },
};

const DOT: Record<EventKind, string> = {
  ride: "bg-[var(--accent)]",
  event: "bg-[#ffc42e]",
  deadline: "bg-black",
  delivery: "bg-[#5aaeff]",
};

const FILTERS: { id: string; label: string; kinds: EventKind[] }[] = [
  { id: "all", label: "Alli", kinds: ["ride", "event", "deadline", "delivery"] },
  { id: "ride", label: "Rides", kinds: ["ride"] },
  { id: "event", label: "Events", kinds: ["event"] },
  { id: "order", label: "Bstellfänschter", kinds: ["deadline", "delivery"] },
];

const noop = () => () => {};

function parts(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d, wd: WEEKDAY[new Date(y, m - 1, d).getDay()] };
}

function Kind({ kind }: { kind: EventKind }) {
  return (
    <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-foreground/60">
      <span aria-hidden className={`h-2 w-2 rounded-full ${DOT[kind]}`} />
      {KIND_LABEL[kind]}
    </span>
  );
}

function Row({ e }: { e: CalEvent }) {
  const [open, setOpen] = useState(false);
  const id = eventId(e);
  const { m, d, wd } = parts(e.date);
  const place = e.place?.replace(/^Treff:\s*/, "");
  const photo = PHOTO[e.kind];
  const dd = `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.`;

  return (
    <li className="border-b border-foreground/10 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`cal-${id}`}
        className="grid w-full grid-cols-[7rem_1fr] items-start gap-x-4 py-4 text-left sm:grid-cols-[9rem_10rem_1fr] sm:gap-x-6"
      >
        {/* date: own column from sm, above the title on phones */}
        <span className="hidden text-xl font-medium leading-tight tracking-tight sm:block">
          {wd}
          <br />
          {dd}
          <Kind kind={e.kind} />
        </span>

        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
        <img
          src={`${photo.src}-320.webp`}
          srcSet={`${photo.src}-320.webp 320w, ${photo.src}-640.webp 640w`}
          sizes="(min-width: 640px) 10rem, 7rem"
          alt={photo.alt}
          width={320}
          height={240}
          loading="lazy"
          decoding="async"
          className="aspect-[4/3] w-full rounded-lg bg-neutral-200 object-cover"
        />

        <span className="min-w-0">
          <span className="block text-sm font-semibold text-foreground/60 sm:hidden">
            {wd}, {dd}
            {e.time && ` · ${e.time}`}
          </span>
          <span className="mt-0.5 block text-xl font-medium leading-tight tracking-tight sm:mt-0 sm:text-2xl">{e.title}</span>
          <span className="mt-1 block truncate text-sm text-foreground/55">
            <span className="hidden sm:inline">{e.time ? `${e.time} Uhr · ` : ""}</span>
            {place ?? (e.kind === "deadline" ? "Bis Mitternacht" : "Ganzer Tag")}
          </span>
          <span className="sm:hidden">
            <Kind kind={e.kind} />
          </span>
        </span>
      </button>

      <div id={`cal-${id}`} hidden={!open} className="pb-5 sm:pl-[22rem]">
        {e.note && <p className="text-foreground/80">{e.note}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`/kalender.ics?e=${id}`} className="rounded-full bg-black px-4 py-2 text-sm font-bold uppercase tracking-wide text-white">
            + Zum Kalender
          </a>
          {e.strava && (
            <a
              href={e.strava}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#fc4c02] px-4 py-2 text-sm font-bold uppercase tracking-wide text-white"
            >
              Route auf Strava ↗
            </a>
          )}
          {e.link && (
            <Link href={e.link.href} className="rounded-full border-2 border-black px-4 py-1.5 text-sm font-bold uppercase tracking-wide">
              {e.link.label}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export function CalendarList() {
  // today only on the client: the server shows the list from its first date, the browser hides what is over
  const today = useSyncExternalStore(noop, todayISO, () => null);
  const [all, setAll] = useState(false);
  const [filter, setFilter] = useState("all");
  const kinds = FILTERS.find((f) => f.id === filter)!.kinds;

  const upcoming = EVENTS.filter((e) => (!today || e.date >= today) && kinds.includes(e.kind)).sort((a, b) =>
    (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")),
  );
  const shown = all ? upcoming : upcoming.slice(0, FIRST);

  // group the shown dates by month
  const months: { key: string; label: string; year: number; items: CalEvent[] }[] = [];
  for (const e of shown) {
    const { y, m } = parts(e.date);
    const key = e.date.slice(0, 7);
    if (months.at(-1)?.key !== key) months.push({ key, label: MONTHS[m - 1], year: y, items: [] });
    months.at(-1)!.items.push(e);
  }

  return (
    <section id="kalender" aria-labelledby="kalender-title" className="mx-auto max-w-4xl px-5 py-20">
      <p className="font-salted -rotate-2 text-xl text-[var(--accent)]">chunsch mit?</p>
      <h2 id="kalender-title" className="mt-2 text-[clamp(2.5rem,11vw,5rem)] font-black uppercase leading-[0.9] tracking-tighter">
        Kalender
      </h2>
      <p className="mt-3 max-w-md text-foreground/60">Rides, Events und Bestellfenster. Tipp auf einen Termin für alle Infos.</p>

      <div role="group" aria-label="Filter" className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setAll(false);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide ${
              filter === f.id ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {months.map((mo) => (
        <div key={mo.key} className="mt-10">
          <h3 className="flex items-baseline justify-between border-b-2 border-foreground pb-2">
            <span className="text-[clamp(2.25rem,9vw,3.75rem)] font-medium uppercase leading-none tracking-tight">{mo.label}</span>
            <span className="text-sm font-semibold text-foreground/50">{mo.year}</span>
          </h3>
          <ul>
            {mo.items.map((e) => (
              <Row key={eventId(e)} e={e} />
            ))}
          </ul>
        </div>
      ))}

      {upcoming.length === 0 && <p className="mt-8 text-foreground/60">Grad nüt plant. Bald meh.</p>}

      {upcoming.length > FIRST && (
        <button
          type="button"
          onClick={() => setAll((a) => !a)}
          className="mt-6 rounded-full border border-foreground/15 px-5 py-2.5 text-sm font-bold uppercase tracking-wide hover:border-foreground"
        >
          {all ? "Weniger aazeige" : `Alli ${upcoming.length} Termin aazeige`}
        </button>
      )}
    </section>
  );
}
