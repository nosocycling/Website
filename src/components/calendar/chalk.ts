/**
 * Chalk on a blackboard, drawn live on a canvas.
 *
 * What is written is a list of Ops (a line, a circle, a word …), each with a start time and a duration;
 * while it plays, every op is drawn up to how far it has got. All chalk lands on the ink layer; on screen the
 * ink is masked with a grain pattern, so it looks dry and broken like real chalk.
 * Wiping: the ink so far moves to the "old" layer, and a sponge rubs it out in sweeps. It never gets it all
 * off: a faint ghost and a little smeared dust stay on the board, like on a real one.
 */

export type Pt = [number, number];
export type Op = { t0: number; dur: number; draw: (g: CanvasRenderingContext2D, k: number) => void };

export const CHALK = {
  white: "#f1efe6",
  yellow: "#f5dc70",
  pink: "#f4a3bd",
  blue: "#9fcdf0",
  orange: "#f5ab6a",
  dim: "rgba(241,239,230,.55)",
};

/** small seeded random, so a drawing looks the same every time it is redrawn */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/* ---------- shapes as wobbly point lists ---------- */

/** a hand-drawn straight line: a gentle wave, a little overshoot at the ends */
export function line(r: () => number, x0: number, y0: number, x1: number, y1: number, amp = 1.2): Pt[] {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / (len || 1), uy = (y1 - y0) / (len || 1);
  const o0 = (r() - 0.3) * 4, o1 = (r() - 0.3) * 4; // overshoot / stop short
  const a = x0 - ux * o0, b = y0 - uy * o0;
  const L = len + o0 + o1;
  const n = Math.max(2, Math.ceil(L / 10));
  const p1 = r() * 6.28, p2 = r() * 6.28, f1 = 1 + r() * 1.5, f2 = 3 + r() * 3;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = amp * (Math.sin(t * f1 * Math.PI + p1) * 0.7 + Math.sin(t * f2 * Math.PI + p2) * 0.3);
    pts.push([a + ux * L * t - uy * off, b + uy * L * t + ux * off]);
  }
  return pts;
}

/** a loop around something: not quite round, and it does not quite close */
export function loop(r: () => number, cx: number, cy: number, rx: number, ry: number): Pt[] {
  const a0 = -2.2 + r() * 0.6;
  const sweep = Math.PI * 2 + 0.3 + r() * 0.35;
  const n = 40;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + sweep * t;
    const k = 1 + 0.06 * Math.sin(a * 2 + r() * 0.3) + (t - 0.5) * 0.1; // wobbly, a little spiral
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return pts;
}

export function star(cx: number, cy: number, R: number, rot = -Math.PI / 2): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= 5; i++) {
    const a = rot + (i * 4 * Math.PI) / 5; // one stroke, like you draw a star
    pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  return pts;
}

/* ---------- drawing ---------- */

/** a chalk stroke along pts, up to k (0..1) of its length */
export function stroke(g: CanvasRenderingContext2D, pts: Pt[], k: number, color: string, width: number) {
  if (k <= 0 || pts.length < 2) return;
  let total = 0;
  const seg: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(d);
    total += d;
  }
  const left = total * Math.min(1, k);
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [w, a, dx, dy] of [
    [width, 0.95, 0, 0],
    [width * 0.55, 0.5, width * 0.35, -width * 0.3], // a second, thinner edge makes the line uneven
  ]) {
    g.globalAlpha = a;
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    let rest = left;
    for (let i = 1; i < pts.length && rest > 0; i++) {
      const d = seg[i - 1];
      const t = Math.min(1, rest / (d || 1));
      g.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t + dx, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t + dy);
      rest -= d;
    }
    g.stroke();
  }
  g.globalAlpha = 1;
}

export type TextStyle = { size: number; font: string; color: string; align?: "left" | "center" | "right"; rotate?: number };

/** chalk writing that appears from left to right as k goes 0 → 1 */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, st: TextStyle, k: number) {
  if (k <= 0) return;
  g.save();
  g.font = `${st.size}px ${st.font}`;
  g.textBaseline = "alphabetic";
  const w = g.measureText(s).width;
  const left = st.align === "center" ? x - w / 2 : st.align === "right" ? x - w : x;
  g.translate(left, y);
  if (st.rotate) g.rotate(st.rotate);
  g.beginPath();
  g.rect(-4, -st.size * 1.3, (w + 8) * Math.min(1, k), st.size * 1.8);
  g.clip();
  g.textAlign = "left";
  g.fillStyle = st.color;
  g.globalAlpha = 0.96;
  g.fillText(s, 0, 0);
  g.globalAlpha = 0.35;
  g.fillText(s, st.size * 0.025, -st.size * 0.02);
  g.restore();
}

export function measure(g: CanvasRenderingContext2D, s: string, size: number, font: string) {
  g.font = `${size}px ${font}`;
  return g.measureText(s).width;
}

/* ---------- the board ---------- */

type Wipe = { dir: 1 | -1; t0: number; path: Pt[]; times: number[]; done: () => void; last: Pt | null };

export function createChalkBoard(canvas: HTMLCanvasElement, opts: { reduced: boolean; sponge: () => { rest: Pt; w: number; h: number; top: number; bottom: number } }) {
  const g = canvas.getContext("2d")!;
  const layer = () => document.createElement("canvas");
  const ink = layer(), old = layer(), dust = layer();
  const gi = ink.getContext("2d")!, go = old.getContext("2d")!, gd = dust.getContext("2d")!;
  let W = 1, H = 1, dpr = 1;
  let ops: Op[] = [];
  let start = 0, end = 0;
  let wipe: Wipe | null = null;
  let sponge: Pt | null = null; // where the sponge is while it moves (else it rests)
  let raf = 0;
  let grain: CanvasPattern | null = null;

  function makeGrain() {
    const c = layer();
    const S = 256;
    c.width = c.height = S;
    const x = c.getContext("2d")!;
    const img = x.createImageData(S, S);
    const r = rng(7);
    for (let i = 0; i < S * S; i++) {
      const v = r();
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = v < 0.16 ? v * 500 : 190 + r() * 65; // mostly chalk, some holes
    }
    x.putImageData(img, 0, 0);
    // the board's grain: thin dry streaks where the chalk skips
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = `rgba(0,0,0,${0.25 + r() * 0.35})`;
      x.lineWidth = 0.6 + r();
      const y = r() * S, x0 = r() * S;
      x.beginPath();
      x.moveTo(x0, y);
      x.lineTo(x0 + 8 + r() * 30, y + (r() - 0.5) * 4);
      x.stroke();
    }
    grain = g.createPattern(c, "repeat");
  }

  function resize(w: number, h: number) {
    W = w;
    H = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [canvas, ink, old, dust]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    for (const x of [g, gi, go, gd]) x.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeGrain();
  }

  const now = () => performance.now();

  /** write these ops (times in ms from now) on a clean ink layer */
  function write(next: Op[], instant = opts.reduced) {
    ops = next;
    start = now();
    end = ops.reduce((m, o) => Math.max(m, o.t0 + o.dur), 0);
    if (instant) start -= end + 1;
    kick();
  }

  function drawInk() {
    const t = now() - start;
    gi.clearRect(0, 0, W, H);
    for (const o of ops) {
      const k = o.dur <= 0 ? (t >= o.t0 ? 1 : 0) : (t - o.t0) / o.dur;
      if (k > 0) o.draw(gi, ease(Math.min(1, k))); // clamp first: past 1 the curve turns back down
    }
  }
  const ease = (k: number) => 1 - Math.pow(1 - k, 2);

  /** sponge it all off, then call done (the next writing can start then) */
  function rubOut(dir: 1 | -1, done: () => void) {
    // everything written so far becomes old chalk, to be rubbed out
    drawInk();
    go.globalCompositeOperation = "source-over";
    go.drawImage(ink, 0, 0, W, H);
    ops = [];
    gi.clearRect(0, 0, W, H);
    if (opts.reduced) {
      go.clearRect(0, 0, W, H);
      done();
      kick();
      return;
    }
    const s = opts.sponge();
    const band = s.h * 1.7;
    const passes = Math.max(2, Math.ceil((s.bottom - s.top) / (band * 0.85)));
    const xa = dir === 1 ? -s.w * 0.2 : W + s.w * 0.2, xb = dir === 1 ? W + s.w * 0.2 : -s.w * 0.2;
    const path: Pt[] = [s.rest];
    const times: number[] = [0];
    let t = 260;
    for (let i = 0; i < passes; i++) {
      const y = s.top + band * 0.45 + ((s.bottom - s.top - band * 0.9) * i) / Math.max(1, passes - 1);
      const [from, to] = i % 2 ? [xb, xa] : [xa, xb];
      path.push([from, y]);
      times.push(t);
      t += 150 + 0.06 * W; // one sweep across
      path.push([to, y + (r01() - 0.5) * 10]);
      times.push(t);
      t += 30;
    }
    path.push(s.rest);
    times.push(t + 300);
    wipe = { dir, t0: now(), path, times, done, last: null };
    kick();
  }
  let rs = 3;
  const r01 = () => ((rs = (rs * 16807) % 2147483647) % 1000) / 1000;

  function stepWipe() {
    if (!wipe) return;
    const t = now() - wipe.t0;
    const { path, times } = wipe;
    let i = times.findIndex((x) => x > t);
    if (i === -1) {
      sponge = null;
      const done = wipe.done;
      wipe = null;
      done();
      return;
    }
    i = Math.max(1, i);
    const k = (t - times[i - 1]) / (times[i] - times[i - 1]);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const p: Pt = [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * e, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * e];
    sponge = p;
    const rubbing = i > 1 && i < path.length - 1; // not on the way there and back
    if (rubbing && wipe.last) {
      const s = opts.sponge();
      const band = s.h * 1.7;
      go.globalCompositeOperation = "destination-out";
      go.strokeStyle = "rgba(0,0,0,.88)"; // two overlapping sweeps leave a faint ghost (~2%)
      go.lineWidth = band;
      go.lineCap = "round";
      go.beginPath();
      go.moveTo(wipe.last[0], wipe.last[1]);
      go.lineTo(p[0], p[1]);
      go.stroke();
      go.globalCompositeOperation = "source-over";
      // a little of it smears into dust
      gd.strokeStyle = "rgba(235,238,232,.012)";
      gd.lineWidth = band * 0.9;
      gd.lineCap = "butt"; // round caps pile up into rows of visible dots
      gd.beginPath();
      gd.moveTo(wipe.last[0], wipe.last[1] + (r01() - 0.5) * 8);
      gd.lineTo(p[0], p[1] + (r01() - 0.5) * 8);
      gd.stroke();
    }
    wipe.last = rubbing ? p : null;
  }

  function drawSponge(at: Pt, s: { w: number; h: number }, tilt: number) {
    g.save();
    g.translate(at[0], at[1]);
    g.rotate(tilt);
    const w = s.w, h = s.h;
    g.shadowColor = "rgba(0,0,0,.45)";
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    // felt underneath
    g.fillStyle = "#4a4a48";
    roundRect(g, -w / 2, -h / 2 + h * 0.5, w, h * 0.5, 4);
    g.fill();
    g.shadowColor = "transparent";
    // wooden back
    const grad = g.createLinearGradient(0, -h / 2, 0, h * 0.1);
    grad.addColorStop(0, "#c9965c");
    grad.addColorStop(1, "#9e6f3e");
    g.fillStyle = grad;
    roundRect(g, -w / 2, -h / 2, w, h * 0.58, 6);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.14)";
    g.fillRect(-w / 2 + 6, -h / 2 + 3, w - 12, 2);
    // chalk dust on the felt
    g.fillStyle = "rgba(240,240,235,.35)";
    const r = rng(11);
    for (let i = 0; i < 60; i++) g.fillRect(-w / 2 + r() * w, h * 0.05 + r() * h * 0.42, 1.4, 1.4);
    g.restore();
  }

  function composite() {
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
    g.drawImage(old, 0, 0, W, H);
    g.drawImage(ink, 0, 0, W, H);
    if (grain) {
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = grain;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
    }
    g.drawImage(dust, 0, 0, W, H);
    const s = opts.sponge();
    const moving = !!sponge;
    const at = sponge ?? s.rest;
    const tilt = moving && wipe ? (wipe.dir === 1 ? -0.08 : 0.08) : -0.02;
    drawSponge(at, s, tilt);
  }

  function frame() {
    raf = 0;
    stepWipe();
    drawInk();
    composite();
    if (wipe || now() - start < end + 30) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  return {
    resize,
    write,
    rubOut,
    redraw: kick,
    get busy() {
      return !!wipe;
    },
    dispose() {
      cancelAnimationFrame(raf);
    },
  };
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** the blackboard itself: slate, a little grain, and the faint smudges of years of chalk */
export function paintSlate(c: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = "#26302b";
  g.fillRect(0, 0, w, h);
  const r = rng(42);
  // old wiping marks: big soft arcs
  g.filter = "blur(18px)";
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(220,228,222,${0.025 + r() * 0.03})`;
    g.lineWidth = 40 + r() * 90;
    g.beginPath();
    const x = r() * w, y = r() * h;
    g.arc(x, y, 120 + r() * 320, r() * 6, r() * 6 + 1 + r() * 2);
    g.stroke();
  }
  g.filter = "none";
  // fine grain
  const n = Math.round((w * h) / 90);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.05})` : `rgba(0,0,0,${r() * 0.12})`;
    g.fillRect(r() * w, r() * h, 1.2, 1.2);
  }
  // darker towards the edges
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(0,0,0,.35)");
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}
