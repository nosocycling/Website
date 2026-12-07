"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { gochi } from "../brochure/fonts";
import { createChalkBoard, paintSlate, type Pt } from "./chalk";
import { EVENTS, KIND_LABEL, MONTHS, MONTHS_SHORT, longDate, monthKey, monthsWithCounts, todayISO, type CalEvent } from "./events";
import { KIND_COLOR, monthOps, type Hit } from "./month-ops";

/*
 * The calendar as a blackboard: the month is written on it in chalk while you watch, the dates get circles,
 * stars and little drawings. Another month: a sponge wipes the board (a ghost of the old chalk stays), then
 * the new month is written. Tapping a date pins a note to the board with the details.
 */

const LEDGE_H = 30; // the wooden chalk ledge at the bottom
const PAD = 28;
const FILTER_H = 64;

type Board = ReturnType<typeof createChalkBoard>;

export function ChalkCalendar({ events = EVENTS }: { events?: CalEvent[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const slateRef = useRef<HTMLCanvasElement>(null);
  const chalkRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<Board | null>(null);
  const months = useMemo(() => monthsWithCounts(events), [events]);
  // "today" is read in the browser only (effects and handlers), never while rendering: the page is prerendered
  const upcoming = (kind?: CalEvent["kind"]) =>
    events.filter((e) => e.date >= todayISO() && (!kind || e.kind === kind)).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

  const [current, setCurrent] = useState(months[0]?.key); // the month on the board (or being written); set to the next dates' month when first seen
  const [hits, setHits] = useState<Hit[]>([]);
  const [note, setNote] = useState<{ hit: Hit; size: { w: number; h: number } } | null>(null); // the board size when it was opened
  const shown = useRef(false); // written at least once (the section has been seen)
  const size = useRef({ w: 1, h: 1 });
  const currentRef = useRef(current);
  const queued = useRef<string | null>(null);
  const picked = useRef(false); // the visitor chose a month

  const font = gochi.style.fontFamily;

  const sponge = () => {
    const { w, h } = size.current;
    const sw = Math.max(86, Math.min(150, w * 0.11)), sh = sw * 0.44;
    const rest: Pt = [w - PAD - sw / 2 - Math.min(140, w * 0.12), h - LEDGE_H - sh * 0.3];
    return { rest, w: sw, h: sh, top: PAD + FILTER_H - 10, bottom: h - LEDGE_H - sh * 0.6 };
  };
  const area = () => {
    const { w, h } = size.current;
    const side = Math.max(18, Math.min(80, w * 0.05));
    return { left: side, right: w - side, top: PAD + FILTER_H + 6, bottom: h - LEDGE_H - sponge().h - 18 };
  };

  // write a month on the (clean) board
  const writeMonth = (key: string, instant = false) => {
    const board = boardRef.current;
    const g = chalkRef.current?.getContext("2d");
    if (!board || !g) return;
    const { ops, hits } = monthOps(g, key, events, area(), font, todayISO(), upcoming("ride"));
    board.write(ops, instant || undefined);
    setHits(hits);
  };

  useEffect(() => {
    const section = sectionRef.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const board = createChalkBoard(chalkRef.current!, { reduced, sponge });
    boardRef.current = board;
    let fontReady = false;
    document.fonts.load(`24px ${font}`).then(() => {
      fontReady = true;
      if (shown.current) writeMonth(currentRef.current!, true);
    });

    const fit = () => {
      const w = section.clientWidth, h = section.clientHeight;
      size.current = { w, h };
      board.resize(w, h);
      paintSlate(slateRef.current!, w, h);
      if (shown.current) writeMonth(currentRef.current!, true);
      else board.redraw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(section);

    // first writing once the board is well in view
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || shown.current) return;
        shown.current = true;
        const up = upcoming();
        if (up && !picked.current) {
          currentRef.current = monthKey(up.date);
          setCurrent(currentRef.current);
        }
        const go = () => writeMonth(currentRef.current!);
        if (fontReady) go();
        else document.fonts.load(`24px ${font}`).then(go);
        io.disconnect();
      },
      { threshold: 0.45 },
    );
    io.observe(section);
    return () => {
      ro.disconnect();
      io.disconnect();
      board.dispose();
      boardRef.current = null;
    };
    // built once; writeMonth reads the latest month through currentRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // another month: wipe, then write it (a click while wiping waits for the wipe and then goes to the last one)
  const goTo = (key: string) => {
    picked.current = true;
    setNote(null);
    if (key === currentRef.current && !boardRef.current?.busy) return;
    const board = boardRef.current;
    if (!board || !shown.current) {
      currentRef.current = key;
      setCurrent(key);
      return;
    }
    if (board.busy) {
      queued.current = key;
      setCurrent(key);
      return;
    }
    const dir = key > currentRef.current! ? 1 : -1;
    currentRef.current = key;
    setCurrent(key);
    setHits([]);
    board.rubOut(dir, () => {
      const next = queued.current ?? key;
      queued.current = null;
      currentRef.current = next;
      writeMonth(next);
    });
  };

  const idx = months.findIndex((m) => m.key === current);
  const list = events.filter((e) => monthKey(e.date) === current).sort((a, b) => a.date.localeCompare(b.date));

  // close the note with Escape or a click elsewhere
  useEffect(() => {
    if (!note) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNote(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [note]);

  return (
    <section
      ref={sectionRef}
      aria-label="Kalender: Rides, Events und Termine"
      className={`${gochi.className} relative h-[100svh] min-h-[640px] overflow-hidden bg-[#26302b] text-[#f1efe6]`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("[data-cal-hit],[data-cal-note]")) setNote(null);
      }}
    >
      <canvas ref={slateRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <canvas ref={chalkRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 h-full w-full" />

      {/* month filter: written on the board's top edge, with how many dates each month has */}
      <nav aria-label="Monat wählen" className="absolute inset-x-0 z-20 flex items-center gap-1 overflow-x-auto px-4 sm:justify-center" style={{ top: PAD - 8, height: FILTER_H }}>
        <ChalkArrow dir={-1} disabled={idx <= 0} onClick={() => idx > 0 && goTo(months[idx - 1].key)} />
        {months.map((m, i) => {
          const active = m.key === current;
          const showYear = i === 0 || m.month === 1;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => goTo(m.key)}
              aria-pressed={active}
              aria-label={`${MONTHS[m.month - 1]} ${m.year}, ${m.count} ${m.count === 1 ? "Termin" : "Termine"}`}
              className={`relative flex shrink-0 items-start gap-1 px-2 py-1 text-xl transition-colors sm:text-2xl ${active ? "text-[#f5dc70]" : "text-[#f1efe6]/75 hover:text-[#f1efe6]"}`}
            >
              <span className="relative">
                {MONTHS_SHORT[m.month - 1]}
                {showYear && <span className="ml-1 text-sm opacity-60">{String(m.year).slice(2)}</span>}
                {active && <ChalkUnderline />}
              </span>
              <span
                className={`-mt-1 grid h-6 min-w-6 place-items-center border-[1.5px] px-1 text-sm leading-none ${m.count ? "" : "opacity-40"}`}
                style={{ borderColor: "currentColor", borderRadius: "48% 52% 45% 55% / 55% 45% 52% 48%", transform: `rotate(${(i % 3) * 4 - 4}deg)` }}
              >
                {m.count}
              </span>
            </button>
          );
        })}
        <ChalkArrow dir={1} disabled={idx >= months.length - 1} onClick={() => idx < months.length - 1 && goTo(months[idx + 1].key)} />
      </nav>

      {/* tap targets over the dates written on the board */}
      {hits.map((h) => (
        <button
          key={h.event.date + h.event.title}
          type="button"
          data-cal-hit
          aria-label={`${h.event.title}, ${longDate(h.event.date)}${h.event.time ? `, ${h.event.time}` : ""}`}
          onClick={() => setNote(note?.hit.event === h.event ? null : { hit: h, size: size.current })}
          className="absolute z-20 cursor-pointer rounded-md outline-none transition-colors hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-[#f5dc70]/70"
          style={{ left: h.x, top: h.y, width: h.w, height: h.h }}
        />
      ))}

      {note && <Note hit={note.hit} size={note.size} onClose={() => setNote(null)} />}

      {/* the chalk ledge (the sponge lies on it, drawn on the canvas) */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 z-0" style={{ height: LEDGE_H }}>
        <div className="absolute inset-0 bg-gradient-to-b from-[#a7774a] to-[#6e4a2a] shadow-[0_-3px_10px_rgba(0,0,0,.45)]" />
        <div className="absolute inset-x-0 top-0 h-[3px] bg-[#c89a68]/70" />
        {[
          { l: "12%", w: 46, c: "#f1efe6", r: -4 },
          { l: "15.5%", w: 30, c: "#f5dc70", r: 6 },
          { l: "19%", w: 38, c: "#f4a3bd", r: -2 },
          { l: "61%", w: 24, c: "#9fcdf0", r: 9 },
        ].map((s, i) => (
          <div key={i} className="absolute top-[-7px] h-[9px] rounded-[3px] shadow-[0_2px_2px_rgba(0,0,0,.35)]" style={{ left: s.l, width: s.w, background: s.c, transform: `rotate(${s.r}deg)` }} />
        ))}
      </div>

      {/* what is on the board, as text (for screen readers and search engines) */}
      <div className="sr-only">
        <h2>
          Kalender {MONTHS[Number(current?.slice(5)) - 1]} {current?.slice(0, 4)}
        </h2>
        <ul>
          {list.map((e) => (
            <li key={e.date + e.title}>
              {longDate(e.date)}
              {e.time ? `, ${e.time}` : ""}: {e.title} ({KIND_LABEL[e.kind]}){e.place ? `, ${e.place}` : ""}. {e.note}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ChalkArrow({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={dir === 1 ? "Nächster Monat" : "Voriger Monat"} className="shrink-0 px-2 text-3xl text-[#f1efe6]/80 hover:text-[#f1efe6] disabled:opacity-25">
      <svg width="34" height="20" viewBox="0 0 34 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: dir === -1 ? "scaleX(-1)" : undefined }}>
        <path d="M2 11 C10 9.5, 20 10.5, 31 9.6" />
        <path d="M24 3.5 L31.5 9.6 L24.5 16" />
      </svg>
    </button>
  );
}

function ChalkUnderline() {
  return (
    <svg aria-hidden className="absolute -bottom-1.5 left-[-4%] h-2 w-[108%]" viewBox="0 0 60 8" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M2 5.5 C14 3.2, 30 4.6, 58 2.8" />
    </svg>
  );
}

/** a sticky note pinned next to the date, with everything about it */
function Note({ hit, size, onClose }: { hit: Hit; size: { w: number; h: number }; onClose: () => void }) {
  const e = hit.event;
  const W = Math.min(290, size.w - 32);
  const right = hit.x + hit.w + 12;
  const left = right + W < size.w - 12 ? right : Math.max(12, hit.x - W - 12);
  const narrow = size.w < 640;
  const x = narrow ? (size.w - W) / 2 : left;
  const y = narrow ? Math.min(hit.y + hit.h + 8, size.h - 280) : Math.max(PAD + FILTER_H, Math.min(hit.y - 10, size.h - 300));
  return (
    <div
      data-cal-note
      role="dialog"
      aria-label={e.title}
      className="absolute z-30 p-5 pt-6 text-[#2a2620] shadow-[0_10px_24px_rgba(0,0,0,.45)]"
      style={{ left: x, top: y, width: W, background: "#fdf3a7", transform: "rotate(-1.5deg)" }}
    >
      {/* tape */}
      <div className="absolute left-1/2 top-[-10px] h-6 w-20 -translate-x-1/2 rotate-[3deg] bg-[rgba(236,226,190,.8)] shadow-[0_1px_2px_rgba(0,0,0,.15)]" />
      <button type="button" onClick={onClose} aria-label="Schliessen" className="absolute right-2 top-1 text-xl leading-none text-black/50 hover:text-black">
        ×
      </button>
      <div className="text-sm uppercase tracking-wider" style={{ color: KIND_COLOR[e.kind] === "#f1efe6" ? "#6b6457" : darken(KIND_COLOR[e.kind]) }}>
        {KIND_LABEL[e.kind]}
      </div>
      <div className="mt-0.5 text-[26px] leading-tight">{e.title}</div>
      <div className="mt-2 text-lg leading-snug">
        {longDate(e.date)}
        {e.time ? `, ${e.time}` : ""}
      </div>
      {e.place && <div className="text-lg leading-snug">{e.place}</div>}
      {e.note && <p className="mt-2 text-lg leading-snug text-black/75">{e.note}</p>}
      {e.link && (
        <Link href={e.link.href} className="mt-3 inline-block rounded-full bg-black px-4 py-1.5 text-base text-white hover:opacity-85">
          {e.link.label} →
        </Link>
      )}
    </div>
  );
}

const darken = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.55);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
