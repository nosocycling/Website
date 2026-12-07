import { CHALK, line, loop, measure, rng, star, stroke, text, type Op, type Pt } from "./chalk";
import { MONTHS, WEEKDAYS, monthKey, shortDate, type CalEvent, type EventKind } from "./events";

/**
 * What gets written on the board for one month, in the order a hand would write it:
 * the month, the grid line by line, the day numbers, then the dates with their marks and notes.
 * Wide screens get a calendar grid; phones a handwritten list (a 7-column grid is too tight for handwriting).
 */

export type Hit = { event: CalEvent; x: number; y: number; w: number; h: number };
export type Area = { left: number; top: number; right: number; bottom: number };

export const KIND_COLOR: Record<EventKind, string> = {
  ride: CHALK.white,
  event: CHALK.blue,
  deadline: CHALK.pink,
  delivery: CHALK.orange,
};

export function monthOps(
  g: CanvasRenderingContext2D,
  key: string,
  events: CalEvent[],
  area: Area,
  font: string,
  today: string,
  next: CalEvent | null,
): { ops: Op[]; hits: Hit[] } {
  const [year, month] = key.split("-").map(Number);
  const list = events.filter((e) => monthKey(e.date) === key).sort((a, b) => a.date.localeCompare(b.date));
  const r = rng(year * 100 + month);
  const ops: Op[] = [];
  let t = 0;
  const add = (dur: number, draw: Op["draw"], gap = 0) => {
    ops.push({ t0: t, dur, draw });
    t += gap;
  };
  const W = area.right - area.left;
  const narrow = W < 640;
  const S = Math.min(1.25, Math.max(0.75, W / 1100)); // overall scale of the writing
  const lw = 2.6 * S;

  // the month, big
  const titleSize = Math.round((narrow ? 40 : 58) * S);
  const titleY = area.top + titleSize;
  const title = `${MONTHS[month - 1]} ${year}`;
  add(520, (c, k) => text(c, title, area.left, titleY, { size: titleSize, font, color: CHALK.white }, k), 380);
  const tw = measure(g, title, titleSize, font);
  const ul = line(r, area.left, titleY + 10 * S, area.left + tw * 0.9, titleY + 8 * S, 1.6);
  add(260, (c, k) => stroke(c, ul, k, CHALK.white, lw), 180);

  // the next ride, as a note in the corner
  if (next && !narrow) {
    const s = Math.round(22 * S);
    const label = `nächster Ride: ${shortDate(next.date)}${next.time ? ` · ${next.time}` : ""}`;
    const x = area.right;
    const y = area.top + titleSize * 0.45;
    add(460, (c, k) => text(c, label, x, y, { size: s, font, color: CHALK.yellow, align: "right" }, k));
    const lx = x - measure(g, label, s, font) - 14 * S;
    const arrow: Pt[] = [[lx - 40 * S, y + 22 * S], [lx - 10 * S, y + 4 * S], [lx - 1 * S, y - 3 * S]];
    add(300, (c, k) => {
      stroke(c, arrow, k, CHALK.yellow, lw * 0.8);
      if (k > 0.95) stroke(c, [[lx - 13 * S, y - 4 * S], [lx - 1 * S, y - 3 * S], [lx - 6 * S, y + 8 * S]], 1, CHALK.yellow, lw * 0.8);
    }, 120);
  }

  const top = titleY + 34 * S;
  const hits: Hit[] = [];
  if (narrow) listLayout();
  else gridLayout();
  return { ops, hits };

  function gridLayout() {
    const first = new Date(year, month - 1, 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    const days = new Date(year, month, 0).getDate();
    const rows = Math.ceil((lead + days) / 7);
    const headH = 30 * S;
    const x0 = area.left, x1 = area.right, y0 = top, y1 = area.bottom;
    const cw = (x1 - x0) / 7, ch = (y1 - y0 - headH) / rows;

    // weekday names
    WEEKDAYS.forEach((d, i) => add(140, (c, k) => text(c, d, x0 + cw * i + 10 * S, y0 + headH * 0.72, { size: Math.round(20 * S), font, color: CHALK.dim }, k), 45));
    t += 60;
    // the grid: horizontal lines, then vertical ones
    for (let i = 0; i <= rows; i++) {
      const y = y0 + headH + ch * i;
      const p = line(r, x0, y, x1, y + (r() - 0.5) * 3, 1.3);
      add(240, (c, k) => stroke(c, p, k, CHALK.white, lw * 0.75), 55);
    }
    for (let i = 0; i <= 7; i++) {
      const x = x0 + cw * i;
      const p = line(r, x, y0 + headH, x + (r() - 0.5) * 3, y1, 1.3);
      add(220, (c, k) => stroke(c, p, k, CHALK.white, lw * 0.75), 45);
    }
    t += 80;

    // day numbers
    const ns = Math.round(Math.min(24 * S, ch * 0.26));
    const cell = (d: number) => {
      const i = lead + d - 1;
      return { x: x0 + cw * (i % 7), y: y0 + headH + ch * Math.floor(i / 7) };
    };
    for (let d = 1; d <= days; d++) {
      const { x, y } = cell(d);
      const iso = `${key}-${String(d).padStart(2, "0")}`;
      const isToday = iso === today;
      add(90, (c, k) => text(c, String(d), x + 9 * S, y + ns + 6 * S, { size: ns, font, color: isToday ? CHALK.yellow : CHALK.white }, k), 18);
      if (isToday && !list.some((e) => e.date === iso)) {
        add(220, (c, k) => text(c, "heute", x + cw - 8 * S, y + ns + 6 * S, { size: Math.round(ns * 0.75), font, color: CHALK.yellow, align: "right" }, k), 30);
      }
    }
    t += 120;

    // the dates: a mark on the day, then the note
    const ls = Math.round(Math.max(13, Math.min(19 * S, cw * 0.105)));
    for (const e of list) {
      const d = Number(e.date.slice(8));
      const { x, y } = cell(d);
      const color = KIND_COLOR[e.kind];
      const nx = x + 9 * S + measure(g, String(d), ns, font) / 2, ny = y + ns * 0.62 + 6 * S;
      mark(e.kind, nx, ny, ns, x + cw, y, color);
      const lines = wrap(e.title, cw - 16 * S, ls);
      lines.forEach((l, i) => add(260, (c, k) => text(c, l, x + 9 * S, y + ns + 12 * S + ls * (1.15 * i + 1), { size: ls, font, color }, k), 160));
      if (e.time && lines.length < 3) {
        const ty = y + ns + 12 * S + ls * (1.15 * lines.length + 1);
        if (ty < y + ch - 4) add(200, (c, k) => text(c, e.time!, x + 9 * S, ty, { size: Math.round(ls * 0.85), font, color: CHALK.dim }, k), 120);
      }
      hits.push({ event: e, x, y, w: cw, h: ch });
      t += 60;
    }
  }

  function listLayout() {
    const rowH = Math.min(92 * S, (area.bottom - top) / Math.max(4, list.length));
    const ds = Math.round(30 * S), ls = Math.round(22 * S), ss = Math.round(16 * S);
    list.forEach((e, i) => {
      const y = top + rowH * i;
      const color = KIND_COLOR[e.kind];
      const d = Number(e.date.slice(8));
      const wd = shortDate(e.date).split(",")[0];
      add(200, (c, k) => text(c, `${wd} ${d}.`, area.left, y + ds, { size: ds, font, color }, k), 120);
      const mx = area.left + measure(g, `${wd} ${d}.`, ds, font) / 2;
      mark(e.kind, mx, y + ds * 0.6, ds, area.left + 128 * S, y, color, true);
      const tx = area.left + 142 * S; // clear of the icon
      add(300, (c, k) => text(c, e.title, tx, y + ls + 2, { size: ls, font, color: CHALK.white }, k), 200);
      const sub = [e.time, e.place?.replace(/^Treff: /, "")].filter(Boolean).join(" · ");
      if (sub) add(260, (c, k) => text(c, sub, tx, y + ls + ss + 10, { size: ss, font, color: CHALK.dim }, k), 160);
      if (i < list.length - 1) {
        const p = line(r, area.left, y + rowH - 8 * S, area.right, y + rowH - 8 * S + (r() - 0.5) * 3, 1);
        add(200, (c, k) => stroke(c, p, k, "rgba(241,239,230,.35)", lw * 0.6), 80);
      }
      hits.push({ event: e, x: area.left, y, w: W, h: rowH - 8 * S });
    });
  }

  /** the mark of a kind of date, around / next to the day number at (nx, ny) */
  function mark(kind: EventKind, nx: number, ny: number, ns: number, cellRight: number, cellTop: number, color: string, list = false) {
    const ic = ns * 0.9;
    const ix = list ? cellRight - ic * 0.9 : cellRight - ic * 0.75 - 6 * S; // icon spot: top right of the cell
    const iy = cellTop + ic * 0.75 + 4 * S;
    if (kind === "ride") {
      if (!list) {
        const p = loop(r, nx, ny, ns * 0.9, ns * 0.75);
        add(320, (c, k) => stroke(c, p, k, color, lw), 140);
      }
      // a little bike
      const R = ic * 0.36;
      const w1 = loop(r, ix - ic * 0.45, iy + ic * 0.15, R, R), w2 = loop(r, ix + ic * 0.45, iy + ic * 0.15, R, R);
      const frame: Pt[] = [[ix - ic * 0.45, iy + ic * 0.15], [ix - ic * 0.1, iy - ic * 0.3], [ix + ic * 0.32, iy - ic * 0.3], [ix + ic * 0.45, iy + ic * 0.15], [ix + ic * 0.32, iy - ic * 0.3], [ix + ic * 0.27, iy - ic * 0.48], [ix + ic * 0.4, iy - ic * 0.5]];
      const fork: Pt[] = [[ix - ic * 0.45, iy + ic * 0.15], [ix + ic * 0.05, iy + ic * 0.15], [ix - ic * 0.1, iy - ic * 0.3]];
      add(220, (c, k) => stroke(c, w1, k, color, lw * 0.7), 120);
      add(220, (c, k) => stroke(c, w2, k, color, lw * 0.7), 120);
      add(260, (c, k) => {
        stroke(c, frame, k, color, lw * 0.7);
        stroke(c, fork, k, color, lw * 0.7);
      }, 160);
    } else if (kind === "event") {
      const p = star(ix, iy, ic * 0.55, -Math.PI / 2 + (r() - 0.5) * 0.3);
      add(360, (c, k) => stroke(c, p, k, color, lw), 200);
    } else if (kind === "deadline") {
      if (!list) {
        const u1 = line(r, nx - ns * 0.7, ny + ns * 0.62, nx + ns * 0.9, ny + ns * 0.58, 0.8);
        const u2 = line(r, nx - ns * 0.6, ny + ns * 0.8, nx + ns * 0.8, ny + ns * 0.78, 0.8);
        add(160, (c, k) => stroke(c, u1, k, color, lw), 100);
        add(160, (c, k) => stroke(c, u2, k, color, lw), 120);
      }
      const bang = line(r, ix, iy - ic * 0.6, ix - ic * 0.05, iy + ic * 0.15, 0.6);
      add(180, (c, k) => {
        stroke(c, bang, k, color, lw * 1.3);
        if (k > 0.9) stroke(c, [[ix - ic * 0.07, iy + ic * 0.42], [ix - ic * 0.05, iy + ic * 0.47]], 1, color, lw * 1.6);
      }, 140);
    } else {
      // delivery: a box
      const b = ic * 0.5;
      const box: Pt[] = [[ix - b, iy - b * 0.4], [ix + b * 0.6, iy - b * 0.4], [ix + b * 0.6, iy + b], [ix - b, iy + b], [ix - b, iy - b * 0.4], [ix - b * 0.5, iy - b], [ix + b, iy - b], [ix + b * 0.6, iy - b * 0.4]];
      const side: Pt[] = [[ix + b, iy - b], [ix + b, iy + b * 0.45], [ix + b * 0.6, iy + b]];
      add(340, (c, k) => {
        stroke(c, box, k, color, lw * 0.85);
        stroke(c, side, k, color, lw * 0.85);
      }, 180);
      if (!list) {
        const p = loop(r, nx, ny, ns * 0.9, ns * 0.75);
        add(300, (c, k) => stroke(c, p, k, color, lw * 0.8), 120);
      }
    }
  }

  function wrap(s: string, maxW: number, size: number) {
    const words = s.split(" ");
    const out: string[] = [];
    let cur = "";
    for (const w of words) {
      const tryS = cur ? `${cur} ${w}` : w;
      if (measure(g, tryS, size, font) > maxW && cur) {
        out.push(cur);
        cur = w;
      } else cur = tryS;
    }
    if (cur) out.push(cur);
    return out.slice(0, 2);
  }
}
