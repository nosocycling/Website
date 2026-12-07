"use client";

import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { Flipbook as Book } from "@/components/flipbook/flipbook-scene";
import { MagazineFlipbook } from "./MagazineFlipbook";
import { buildPages, drawFirstSpread } from "./pages";
import { anton, gochi } from "./fonts";
import { PAGE_H, PLATE_ASPECT, TL, createTableScene } from "./table-scene";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/** frames of the two AI videos, made by video/brochure-drop/extract_frames.py */
type Manifest = { w: number; h: number; fps: number; drop: number; crane: number };
const BASE = "/brochure/frames";
const frameUrl = (clip: "drop" | "crane", i: number) => `${BASE}/${clip}/${String(i + 1).padStart(4, "0")}.webp`;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// where the NOSO catalogue lies in the last frame of the drop clip (share of the 1600×900 frame)
const MAG_IN_FRAME = { x: 784 / 1600, y: 445 / 900, h: 220 / 900 };
// At the start the table sits smaller and lower, always below the hero's advertising column, whose base
// hangs into this section; it grows to the full frame while the camera move begins
// (the frames are white around the table, so no edge shows).
const START = {
  scale: 0.7, // at most this share of the full (cover) frame size
  maxWidth: 1.15, // frame width ÷ screen width at most, so phones see the whole table
  gap: 0.06, // free space between the column's lowest pixel and the back edge of the table (share of the screen height)
  bottom: 0.97, // the table's feet end here at the latest (share of the screen height)
  fade: 0.22, // the frame's top edge fades into the page over this share of the frame height
};
const TABLE = { back: 0.2, feet: 0.9 }; // back edge of the table top and the feet, share of the drop clip's frame height
const GROW_END = TL.crane0 + 0.09;
const REWIND_AT = TL.html1 + 0.6 * (TL.focus - TL.html1); // below this the magazine goes back to its first spread
const SETTLE_SCROLL = 0.04; // scrolling (share of the screen height) after the table has settled, before the drop plays
// the sharp cover laid over the video's catalogue once it rests (the same picture the 3D brochure uses)
const COVER_SRC = "/brochure/noso-cover-video.jpg";
const COVER_W = 1024, COVER_H = 1536;
/** corners of the catalogue in the frames (top-left, top-right, bottom-right, bottom-left), by video/brochure-drop/track_cover.py */
type CoverTrack = { drop: number[]; dropTint: number[]; crane: number[][]; craneTint: number[][] };

/** CSS matrix3d that maps a w×h box onto the quad q = [x0,y0, x1,y1, x2,y2, x3,y3] (clockwise from top-left) */
function quadMatrix(w: number, h: number, q: number[]) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den;
  const k = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(",")})`;
}
const COLUMN_FALLBACK = 0.45; // column base depth (share of the screen height) if it cannot be measured

/**
 * Below the hero: cycling magazines on a coffee table.
 * 1. Scrolling a little plays the drop video: the NOSO catalogue falls out of the camera and slaps onto the table.
 * 2. Scrolling on scrubs the second video: the camera cranes up until it looks straight down onto the brochure.
 * 3. Its last frame is reproduced live in three.js; the cover opens and the view zooms to the page size,
 * 4. where the 3D flipbook (MagazineFlipbook) takes over.
 * After the first full pass the videos do not run backwards again: scrolling back up keeps the table photo,
 * and scrolling down zooms straight from it into the brochure (and back out).
 */
export function BrochureTable() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const magRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLButtonElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const coverWrapRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const tintRef = useRef<HTMLDivElement>(null);
  const pages = useMemo(() => buildPages(), []);

  // scroll so far that the brochure is open and the magazine shows
  function openMagazine() {
    const section = sectionRef.current!;
    const total = section.offsetHeight - stageRef.current!.clientHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + total * (TL.focus + 0.01), behavior: "smooth" });
  }
  const onOpen = useEffectEvent(openMagazine);

  useLayoutEffect(() => {
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const film = filmRef.current!;
    const ctx = film.getContext("2d")!;
    const scene = createTableScene(liveRef.current!, { plate: "/brochure/plate-topdown.jpg", emptyPlate: "/brochure/plate-topdown-empty.jpg", cover: "/brochure/noso-cover-video.jpg", bakedShadow: false, drawInsidePages: drawFirstSpread });

    let disposed = false;
    let progress = 0;
    let wantDrop = false;
    let dropPos = 0; // current frame of the drop clip (fractional)
    let cranePos = 0; // current frame of the crane clip
    let shown = ""; // what is drawn now, to skip identical redraws
    let seen = false; // the whole intro has played once: from now on zoom instead of replaying the videos
    const clips: { drop: (HTMLImageElement | null)[]; crane: (HTMLImageElement | null)[] } = { drop: [], crane: [] };
    let man: Manifest | null = null;
    let track: CoverTrack | null = null;
    let onFilm: { clip: "drop" | "crane"; i: number } | null = null; // the frame drawn on the film now
    fetch(`${BASE}/cover-track.json`).then((r) => r.json()).then((t: CoverTrack) => { track = t; }).catch(() => {});

    // load all frames, the first and last of each clip first
    fetch(`${BASE}/manifest.json`).then((r) => r.json()).then((m: Manifest) => {
      if (disposed) return;
      man = m;
      clips.drop = Array(m.drop).fill(null);
      clips.crane = Array(m.crane).fill(null);
      const order: ["drop" | "crane", number][] = [["drop", 0], ["drop", m.drop - 1], ["crane", m.crane - 1]];
      for (let i = 1; i < m.drop - 1; i++) order.push(["drop", i]);
      for (let i = 0; i < m.crane - 1; i++) order.push(["crane", i]);
      let next = 0;
      const pump = () => {
        if (disposed || next >= order.length) return;
        const [clip, i] = order[next++];
        const img = new Image();
        img.decoding = "async";
        img.onload = () => { clips[clip][i] = img; shown = ""; pump(); };
        img.onerror = pump;
        img.src = frameUrl(clip, i);
      };
      for (let k = 0; k < 6; k++) pump(); // six downloads at a time
    });

    function nearest(list: (HTMLImageElement | null)[], i: number): [HTMLImageElement, number] | null {
      for (let d = 0; d < list.length; d++) {
        if (list[i - d]) return [list[i - d]!, i - d];
        if (list[i + d]) return [list[i + d]!, i + d];
      }
      return null;
    }
    // How deep the hero's column (drawn over this section) reaches into the stage, as a share of its height.
    // Read from the column's own canvas: its lowest visible pixel. The column and the stage scroll together
    // until the stage pins, so this one number keeps the table clear of it the whole way in.
    let column = COLUMN_FALLBACK;
    function measureColumn() {
      const c = document.querySelector<HTMLCanvasElement>('section[aria-label="NOSO Cycling"] canvas');
      if (!c || !c.width) return;
      try {
        const k = 6;
        const t = document.createElement("canvas");
        t.width = Math.ceil(c.width / k);
        t.height = Math.ceil(c.height / k);
        const x = t.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(c, 0, 0, t.width, t.height);
        const d = x.getImageData(0, 0, t.width, t.height).data;
        for (let y = t.height - 1; y >= 0; y--) {
          for (let i = 0; i < t.width; i++) {
            if (d[(y * t.width + i) * 4 + 3] > 16) {
              const r = c.getBoundingClientRect();
              const low = r.top + ((y + 1) / t.height) * r.height;
              column = Math.max(0, (low - section.getBoundingClientRect().top) / stage.clientHeight);
              shown = "";
              return;
            }
          }
        }
      } catch {
        /* keep the last value */
      }
    }

    // where a video frame sits on the stage: object-fit cover, centred (as the 3D scene assumes),
    // smaller and lower (start) before the camera move begins
    let grow = 0; // 0 = start framing, 1 = full frame; follows the scroll smoothly
    let pinnedBy = 0; // screen heights scrolled since the stage pinned
    // The table at the start: below the hero's column while that still hangs into the stage, rising with it
    // as it scrolls away, until it rests in the middle of the screen (settled: only then does the drop play).
    function startTable(W: number, H: number, pinned: number) {
      const col = Math.max(0, column - pinned); // the column's base, measured from the top of the stage
      const below = col > 0 ? (col + START.gap) * H : 0; // the table's back edge must stay below it
      const size = (b: number) => Math.min(
        Math.max(W / man!.w, H / man!.h) * man!.h * START.scale,
        (W / man!.w) * START.maxWidth * man!.h,
        Math.max(0.2 * H, START.bottom * H - Math.max(0.12 * H, b)) / (TABLE.feet - TABLE.back),
      );
      const fh = size(below);
      const centred = (H - (TABLE.feet - TABLE.back) * fh) / 2;
      // settled: centred, and no longer growing
      return { fh, top: Math.max(centred, below), settled: below <= centred && fh >= size(0) - 0.5 };
    }
    function framing(W: number, H: number) {
      const t = 1 - grow;
      const cover = Math.max(W / man!.w, H / man!.h);
      const { fh, top } = startTable(W, H, pinnedBy);
      const s = cover + (fh / man!.h - cover) * t;
      const y0 = top - TABLE.back * fh;
      const y = (H - man!.h * cover) / 2 + (y0 - (H - man!.h * cover) / 2) * t;
      return { s, t, x: (W - man!.w * s) / 2, y };
    }
    function draw(clip: "drop" | "crane", i: number) {
      if (!man) return;
      const W = film.width, H = film.height;
      const f = framing(W, H);
      const key = `${clip}${i}:${f.s.toFixed(4)}:${f.y.toFixed(1)}`;
      if (key === shown) return;
      const hit = nearest(clips[clip], i);
      if (!hit) return;
      const [img, at] = hit;
      shown = key;
      onFilm = { clip, i: at };
      ctx.clearRect(0, 0, W, H); // the page is white behind the canvas
      ctx.drawImage(img, f.x, f.y, man.w * f.s, man.h * f.s);
      if (f.t > 0.001) {
        // the smaller frame's edges would show (the falling catalogue cut off at the top, a line in the
        // floor shadow at the sides): fade them out into the white page
        const fw = man.w * f.s, fh = man.h * f.s;
        const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
          const g = ctx.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, `rgba(0,0,0,${f.t})`);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(rx, ry, rw, rh);
        };
        const top = START.fade * fh, side = 0.08 * fw;
        ctx.globalCompositeOperation = "destination-out";
        edge(0, f.y, 0, f.y + top, f.x, f.y, fw, top);
        edge(f.x, 0, f.x + side, 0, f.x, f.y, side, fh);
        edge(f.x + fw, 0, f.x + fw - side, 0, f.x + fw - side, f.y, side, fh);
        ctx.globalCompositeOperation = "source-over";
      }
    }

    function paint() {
      const liveEl = liveRef.current!;
      let filmZoom = "";
      zoom = null;
      if (seen && man) {
        // hold the table photo and zoom into the catalogue, then fade over to the live brochure
        const z = easeInOut(seg(progress, TL.crane0, TL.handoff));
        const fade = seg(progress, TL.handoff - 0.025, TL.handoff); // only once the zoom has (almost) arrived where the 3D brochure is
        film.style.visibility = fade < 1 ? "visible" : "hidden";
        liveEl.style.visibility = fade > 0 ? "visible" : "hidden";
        liveEl.style.opacity = String(fade);
        if (z > 0.0005) {
          const W = stage.clientWidth, H = stage.clientHeight;
          const { s, x, y } = framing(W, H);
          const mx = x + MAG_IN_FRAME.x * man.w * s;
          const my = y + MAG_IN_FRAME.y * man.h * s;
          const startH = W / H > PLATE_ASPECT ? PLATE_ASPECT * (H / W) : 1; // as in table-scene
          const target = (PAGE_H * H) / startH; // brochure height on screen when the live scene starts
          const k = 1 + (target / (MAG_IN_FRAME.h * man.h * s) - 1) * z;
          const tx = mx + (W / 2 - mx) * z - mx * k;
          const ty = my + (H / 2 - my) * z - my * k;
          filmZoom = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(4)})`;
          zoom = { tx, ty, k };
        }
      } else {
        const live = progress >= TL.handoff && man !== null && cranePos >= man.crane - 1.5;
        film.style.visibility = live ? "hidden" : "visible";
        liveEl.style.visibility = live ? "visible" : "hidden";
        liveEl.style.opacity = "1";
      }

      const o = seg(progress, TL.html0, TL.html1);
      // once the catalogue is open it lifts towards you and the table behind it goes soft
      const f = seg(progress, TL.html1, TL.focus);
      const ease = f * f * (3 - 2 * f);
      const soft = ease > 0.001 ? `blur(${(ease * 7).toFixed(2)}px) brightness(${(1 - 0.1 * ease).toFixed(3)})` : "";
      const grow = ease > 0.001 ? `scale(${(1 + 0.03 * ease).toFixed(4)})` : ""; // hides the blurred edges
      for (const c of [film, liveEl]) c.style.filter = soft;
      liveEl.style.transform = grow;
      film.style.transformOrigin = filmZoom ? "0 0" : "";
      film.style.transform = filmZoom || grow;
      veilRef.current!.style.opacity = String(ease);
      placeCover();
      const mag = magRef.current;
      if (mag) {
        // no scaling of the book itself: that would blur its sharp HTML pages (the table going soft is the lift)
        mag.style.opacity = String(o);
        // leaving the magazine (scrolling back up), it turns back to the first spread before it fades into the
        // 3D brochure, which is open there; you can leaf through it only above that point
        const open = progress >= REWIND_AT;
        if (!open) bookRef.current?.goTo(1);
        mag.style.pointerEvents = o > 0.95 && open ? "auto" : "none";
        mag.style.visibility = o > 0 ? "visible" : "hidden";
      }
      introRef.current!.style.opacity = String(1 - seg(dropPos, 2, 10));
      const landed = man !== null && dropPos >= man.drop - 1;
      const hint = landed ? 1 - seg(progress, TL.crane0 - 0.02, TL.crane0 + 0.04) : 0;
      hintRef.current!.style.opacity = String(hint);
      hintRef.current!.style.pointerEvents = hint > 0.5 ? "auto" : "none";
      stage.style.cursor = landed && progress < TL.crane0 ? "pointer" : "";
    }

    // The sharp cover over the catalogue in the video, from the moment it lies still on the table: it follows
    // the corners tracked in every frame (cover-track.json) and the film's own zoom, so it stays crisp.
    let coverOn = false;
    // the zoom into the still table photo (after the first pass): the cover is placed straight in screen space,
    // so the browser draws it at its final size instead of enlarging a small picture
    let zoom: { tx: number; ty: number; k: number } | null = null;
    function placeCover() {
      const wrap = coverWrapRef.current!, el = coverRef.current!, tintEl = tintRef.current!;
      let quad: number[] | null = null, tint: number[] = [1, 1, 1];
      if (man && track && onFilm && film.style.visibility !== "hidden") {
        if (onFilm.clip === "drop" && onFilm.i === man.drop - 1) [quad, tint] = [track.drop, track.dropTint];
        else if (onFilm.clip === "crane") [quad, tint] = [track.crane[onFilm.i], track.craneTint[onFilm.i]];
      }
      const on = quad !== null;
      if (on !== coverOn) {
        coverOn = on;
        el.style.transition = on ? "opacity 0.35s ease-out" : "none"; // fades in as it comes to rest, gone at once when it moves
        el.style.opacity = on ? "1" : "0";
      }
      if (!quad || !man) return;
      const { s, x, y } = framing(stage.clientWidth, stage.clientHeight);
      let q = quad.map((v, k) => (k % 2 ? y + v * s : x + v * s));
      if (zoom) {
        const { tx, ty, k } = zoom;
        q = q.map((v, i) => (i % 2 ? ty : tx) + v * k);
      }
      el.style.transform = quadMatrix(COVER_W, COVER_H, q);
      tintEl.style.backgroundColor = `rgb(${tint.map((c) => Math.round(255 * c)).join(",")})`;
      wrap.style.transform = zoom ? "" : film.style.transform;
      wrap.style.transformOrigin = zoom ? "" : film.style.transformOrigin;
      wrap.style.filter = film.style.filter;
    }

    // frames chase their targets: the drop plays at real speed, the crane follows the scroll smoothly
    let raf = 0;
    let prev = performance.now();
    function loop() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (man && !seen && progress >= TL.handoff && cranePos >= man.crane - 1.5) seen = true;
      // the drop plays once the table rests in the middle of the screen (and a little more scrolling)
      if (man && !wantDrop && pinnedBy > SETTLE_SCROLL && startTable(stage.clientWidth, stage.clientHeight, pinnedBy - SETTLE_SCROLL).settled) wantDrop = true;
      const ease = Math.min(1, dt * 7);
      if (man && seen) {
        dropPos = man.drop - 1;
        grow += (easeInOut(seg(progress, TL.crane0, GROW_END)) - grow) * ease;
        draw("drop", man.drop - 1);
      } else if (man) {
        const past = progress >= TL.crane0;
        const dropTarget = wantDrop || past ? man.drop - 1 : 0;
        if (progress > TL.crane1) dropPos = man.drop - 1; // jumped in deep (link, reload)
        const step = man.fps * dt * (dropTarget > dropPos ? 1 : 2);
        dropPos = dropTarget > dropPos ? Math.min(dropTarget, dropPos + step) : Math.max(dropTarget, dropPos - step);
        const landed = dropPos >= man.drop - 1;
        // the camera move waits until the catalogue has landed, then catches up with the scroll smoothly
        const craneTarget = landed ? seg(progress, TL.crane0, TL.crane1) * (man.crane - 1) : 0;
        cranePos += (craneTarget - cranePos) * ease;
        if (Math.abs(craneTarget - cranePos) < 0.02) cranePos = craneTarget;
        grow += ((landed ? easeInOut(seg(progress, TL.crane0, GROW_END)) : 0) - grow) * ease;
        if (Math.abs(grow - Math.round(grow)) < 0.0005) grow = Math.round(grow);
        if (!landed || (progress < TL.crane0 && cranePos < 0.5)) draw("drop", Math.round(dropPos));
        else draw("crane", Math.round(cranePos));
      }
      paint();
      raf = requestAnimationFrame(loop);
    }

    function onScroll() {
      const total = section.offsetHeight - stage.clientHeight;
      progress = clamp01(-section.getBoundingClientRect().top / total);
      // the catalogue drops as soon as the whole table is in view, plus a little more scrolling;
      // it rewinds only when the table has mostly left the screen again
      const past = -section.getBoundingClientRect().top / stage.clientHeight;
      pinnedBy = Math.max(0, past);
      if (past < TL.undropAt) wantDrop = false;
      if (progress > TL.crane1 || (seen && progress > TL.crane1 - 0.08)) scene.setProgress(progress);
    }
    function fit() {
      const dpr = Math.min(window.devicePixelRatio, 2);
      film.width = Math.round(stage.clientWidth * dpr);
      film.height = Math.round(stage.clientHeight * dpr);
      shown = "";
      scene.resize(stage.clientWidth, stage.clientHeight);
      measureColumn();
      onScroll();
      scene.setProgress(progress);
    }
    // run the loop only while the section is on screen
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { prev = performance.now(); loop(); }
    });
    io.observe(section);
    fit();
    const remeasure = window.setTimeout(measureColumn, 1500); // the column draws after its photo has loaded
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    const onClick = (e: MouseEvent) => {
      if (man && dropPos >= man.drop - 1 && progress < TL.crane0 && !(e.target as HTMLElement).closest("button")) onOpen();
    };
    stage.addEventListener("click", onClick);
    return () => {
      disposed = true;
      window.clearTimeout(remeasure);
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      stage.removeEventListener("click", onClick);
      scene.dispose();
    };
  }, []);

  return (
    <>
      {/* white strip the hero's column base reaches into */}
      <div className="h-[14vh] bg-white" aria-hidden />
      <section ref={sectionRef} className="relative h-[560vh] bg-white" aria-label="Der NOSO Kit Katalog">
        <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
          <canvas ref={filmRef} className="absolute inset-0 h-full w-full" />
          <div ref={coverWrapRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <div ref={coverRef} className="absolute left-0 top-0 origin-top-left opacity-0" style={{ width: COVER_W, height: COVER_H }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- warped with matrix3d, needs its natural size */}
              <img src={COVER_SRC} alt="" width={COVER_W} height={COVER_H} className="block h-full w-full" />
              <div ref={tintRef} className="absolute inset-0 mix-blend-multiply" />
            </div>
          </div>
          <canvas ref={liveRef} className="invisible absolute inset-0 h-full w-full" />

          <div ref={introRef} className="pointer-events-none absolute left-6 top-[8svh] sm:left-12 lg:left-20">
            <p className={`${anton.className} text-sm tracking-[0.2em] text-black/50`}>DER KATALOG</p>
            <h2 className={`${anton.className} mt-2 text-[clamp(2.2rem,5vw,4.5rem)] leading-[0.95] text-black`}>
              DROP 01
              <br />
              KOMMT GLEICH.
            </h2>
          </div>

          <button
            ref={hintRef}
            type="button"
            onClick={openMagazine}
            className={`${gochi.className} absolute bottom-[7svh] left-1/2 -translate-x-1/2 -rotate-3 whitespace-nowrap text-2xl text-black opacity-0 transition-opacity duration-300 sm:text-3xl`}
          >
            scroll weiter – oder klick aufs Heft ↓
          </button>

          {/* darkens the edges of the blurred table so the eye goes to the open catalogue */}
          <div
            ref={veilRef}
            className="pointer-events-none absolute inset-0 opacity-0"
            style={{ background: "radial-gradient(ellipse 70% 65% at 50% 48%, transparent 40%, rgba(20,14,8,.28) 100%)" }}
          />

          <div ref={magRef} className="invisible absolute inset-0 opacity-0">
            <MagazineFlipbook pages={pages} bookRef={bookRef} />
          </div>
        </div>
      </section>
    </>
  );
}
