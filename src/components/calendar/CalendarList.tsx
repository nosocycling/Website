"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { EVENTS, KIND_LABEL, MONTHS_SHORT, longDate, todayISO, type CalEvent, type EventKind } from "./events";
import { eventId } from "@/lib/ics";

/*
 * Section 5 on the homepage: the next dates as a short list, a bit like Apple Kalender. Tap a date for the
 * details and "Zum Kalender hinzufügen" (.ics); at the bottom the whole calendar to subscribe to.
 */

const FIRST = 4; // dates shown before "Alle Termine"
const WEEKDAY = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const KIND_STYLE: Record<EventKind, string> = {
  ride: "bg-[var(--accent)] text-black",
  event: "bg-[#ffd36e] text-black",
  deadline: "bg-black text-white",
  delivery: "bg-[#8cc8ff] text-black",
};

const noop = () => () => {};

function DateTile({ date }: { date: string }) {
  const [y, m, d] = date.split("-").map(Number);
  const wd = WEEKDAY[new Date(y, m - 1, d).getDay()];
  return (
    <div className="w-14 shrink-0 overflow-hidden rounded-xl bg-white text-center shadow-[0_1px_0_rgba(0,0,0,0.06),0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
      <div className="bg-[var(--accent)] py-0.5 text-[10px] font-black uppercase tracking-widest text-black">{wd}</div>
      <div className="pt-0.5 text-2xl font-black leading-none tracking-tighter">{d}</div>
      <div className="pb-1 text-[10px] font-bold uppercase tracking-wider text-black/50">{MONTHS_SHORT[m - 1]}</div>
    </div>
  );
}

function Row({ e }: { e: CalEvent }) {
  const [open, setOpen] = useState(false);
  const id = eventId(e);
  const place = e.place?.replace(/^Treff:\s*/, "");
  return (
    <li className="border-b border-foreground/10 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`cal-${id}`}
        className="flex w-full items-center gap-4 py-3 text-left"
      >
        <DateTile date={e.date} />
        <span className="min-w-0 flex-1">
          <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${KIND_STYLE[e.kind]}`}>
            {KIND_LABEL[e.kind]}
          </span>
          <span className="mt-1 block truncate text-lg font-black uppercase leading-tight tracking-tight">{e.title}</span>
          <span className="block truncate text-sm text-foreground/55">
            {[e.time && `${e.time} Uhr`, place].filter(Boolean).join(" · ") || "Ganzer Tag"}
          </span>
        </span>
        <span aria-hidden className={`text-2xl text-foreground/40 transition-transform duration-200 ${open ? "rotate-45" : ""}`}>+</span>
      </button>

      <div id={`cal-${id}`} hidden={!open} className="pb-5 pl-[4.5rem]">
        <p className="text-sm font-semibold text-foreground/60">{longDate(e.date)}</p>
        {e.note && <p className="mt-2 text-foreground/80">{e.note}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={`/kalender.ics?e=${id}`}
            className="rounded-full bg-black px-4 py-2 text-sm font-bold uppercase tracking-wide text-white"
          >
            + Zum Kalender
          </a>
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
  const host = useSyncExternalStore(noop, () => window.location.host, () => null);
  const [all, setAll] = useState(false);

  const upcoming = EVENTS.filter((e) => !today || e.date >= today).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  const shown = all ? upcoming : upcoming.slice(0, FIRST);

  const webcal = host ? `webcal://${host}/kalender.ics` : "/kalender.ics";
  const google = host ? `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(`webcal://${host}/kalender.ics`)}` : undefined;

  return (
    <section id="kalender" aria-labelledby="kalender-title" className="mx-auto max-w-3xl px-5 py-20">
      <p className="font-salted -rotate-2 text-xl text-[var(--accent)]">kommsch mit?</p>
      <h2 id="kalender-title" className="mt-2 text-[clamp(2.5rem,11vw,5rem)] font-black uppercase leading-[0.9] tracking-tighter">
        Kalender
      </h2>
      <p className="mt-3 max-w-md text-foreground/60">Rides, Events und Bestellschluss. Tipp auf einen Termin für alle Infos.</p>

      <ul className="mt-8 rounded-3xl bg-neutral-100 px-4 sm:px-6">
        {shown.map((e) => (
          <Row key={eventId(e)} e={e} />
        ))}
      </ul>

      {upcoming.length > FIRST && (
        <button
          type="button"
          onClick={() => setAll((a) => !a)}
          className="mt-4 text-sm font-bold uppercase tracking-wide text-foreground/60 underline-offset-4 hover:text-foreground hover:underline"
        >
          {all ? "Weniger anzeigen" : `Alle ${upcoming.length} Termine anzeigen`}
        </button>
      )}

      {/* subscribe: new dates show up in your own calendar by themselves */}
      <div className="mt-10 flex flex-col gap-4 rounded-3xl bg-neutral-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-xl font-black uppercase leading-tight tracking-tight">Nie mehr einen Ride verpassen</p>
          <p className="mt-1 text-sm text-white/60">Abonniere den Kalender, neue Termine erscheinen automatisch bei dir.</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <a href={webcal} className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-black">
            Abonnieren
          </a>
          {google && (
            <a href={google} target="_blank" rel="noopener noreferrer" className="rounded-full border-2 border-white/40 px-5 py-2 text-sm font-bold uppercase tracking-wide">
              Google Kalender
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
