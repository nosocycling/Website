"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { anton } from "../brochure/fonts";

/*
 * "Become a friend": a cyclist rides across the screen with the scroll while a banner slides the other way under him.
 * Once both sit 5% from the edges they rise to the top, the text comes in on the left and the riders of the
 * shooting get stuck to the wall on the right like stickers. With the last sticker the rider and the banner leave.
 * The rider is a sticker too: the body (4 pedal positions, swapped like stop motion) over two spinning wheel stickers.
 */

// scroll progress (0 = section pinned, 1 = end of the section); negative while it is still scrolling into view
const P = {
  ride0: -0.12, ride1: 0.42, // cyclist and banner cross the screen
  rise0: 0.42, rise1: 0.55, // both move up to the top
  text0: 0.52, text1: 0.66, // text comes in
  stick0: 0.58, stickStep: 0.05, stickLen: 0.07, // stickers, one after the other
  exit0: 0.79, exit1: 0.93, // with the last sticker the rider rides off to the right, the banner slides off to the left
};

const STICKERS = [
  { src: "/friends/friend-1.webp", alt: "NOSO Fahrer trinkt aus der Flasche", w: 624, l: 0, t: 4, h: 60, r: -7 },
  { src: "/friends/friend-3.webp", alt: "NOSO Fahrer in der Weste", w: 628, l: 37, t: 0, h: 56, r: -3 },
  { src: "/friends/friend-2.webp", alt: "NOSO Fahrer isst ein Gummibärchen", w: 629, l: 17, t: 37, h: 62, r: 5 },
  { src: "/friends/friend-5.webp", alt: "NOSO Fahrer mit Bananenschale", w: 505, l: 73, t: 5, h: 58, r: 6 },
  { src: "/friends/friend-4.webp", alt: "NOSO Fahrer streckt eine Banane hin", w: 438, l: 57, t: 38, h: 61, r: -5 },
];
const STICKER_H = 900;
const COLLAGE_ASPECT = 1.45; // width / height of the sticker wall

// the rider sticker (scripts/build_rider_sticker.py → public/friends/rider/rider.json), in body-image pixels.
// Per pedal position 3 layers: far leg (behind everything) · wheels · bare bike · rider with the near leg (front),
// so the far leg disappears behind the frame and the wheels like on a real bike.
const RIDER = { w: 952, h: 902, frames: 4, wheel: 360, rear: [196, 700], front: [751, 700] } as const;
const TYRE_R = 180;
const STEP = 0.11; // a new pedal position every 11% of the rider's width ridden: stop motion, not video

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/** one layer of the rider in all pedal positions, only the current one visible */
function layerFrames(layer: "far" | "bike" | "rider") {
  return Array.from({ length: RIDER.frames }, (_, i) => (
    // eslint-disable-next-line @next/next/no-img-element -- stop-motion frames, all loaded, one visible
    <img
      key={`${layer}-${i}`}
      data-frame={i}
      src={`/friends/rider/${layer}-${i}.webp`}
      alt=""
      className="absolute inset-0 h-full w-full"
      style={{ visibility: i ? "hidden" : "visible" }}
    />
  ));
}

export function FriendsJoin({ date }: { date: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const riderRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const collageRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!, stage = stageRef.current!;
    const rider = riderRef.current!, banner = bannerRef.current!, text = textRef.current!, collage = collageRef.current!;
    const hint = hintRef.current!;
    const wheels = Array.from(rider.querySelectorAll<HTMLElement>("[data-wheel]"));
    const bodies = Array.from(rider.querySelectorAll<HTMLElement>("[data-frame]"));
    let frame = -1;
    const lines = Array.from(text.querySelectorAll<HTMLElement>("[data-line]"));
    const stickers = Array.from(collage.querySelectorAll<HTMLElement>("[data-sticker]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let L = { vw: 1, vh: 1, cw: 1, ch: 1, gap: 0, bh: 0, bw: 0, s: 1, top0: 0, top1: 0 };

    function fit() {
      const vw = stage.clientWidth, vh = stage.clientHeight;
      const mobile = vw < 768;
      const cw = Math.min(vw * (mobile ? 0.5 : 0.25), vh * 0.5);
      const ch = (cw * RIDER.h) / RIDER.w;
      rider.style.width = `${cw}px`;

      // banner: as big as it can be while it still fits into 90% of the width
      let fs = mobile ? vw * 0.08 : Math.min(vw * 0.05, vh * 0.085);
      banner.style.fontSize = `${fs}px`;
      if (banner.offsetWidth > vw * 0.9) {
        fs *= (vw * 0.9) / banner.offsetWidth;
        banner.style.fontSize = `${fs}px`;
      }
      const bh = banner.offsetHeight;
      const gap = ch * 0.02;
      const s = mobile ? 0.5 : 0.45; // size of the header at the top
      const top0 = (vh - (ch + gap + bh)) / 2;
      const top1 = vh * (mobile ? 0.03 : 0.035);

      // content below the header
      const headBottom = top1 + (ch + gap + bh) * s;
      const cTop = headBottom + vh * (mobile ? 0.03 : 0.05);
      const cBottom = vh * 0.96;
      const side = vw * 0.05;
      if (mobile) {
        text.style.left = `${side}px`;
        text.style.top = `${cTop}px`;
        text.style.width = `${vw - 2 * side}px`;
        const boxTop = cTop + text.offsetHeight + vh * 0.025;
        const w = Math.min(vw - 2 * side, (cBottom - boxTop) * COLLAGE_ASPECT);
        Object.assign(collage.style, { left: `${(vw - w) / 2}px`, top: `${boxTop}px`, width: `${w}px`, height: `${w / COLLAGE_ASPECT}px` });
      } else {
        const tw = Math.min(vw * 0.38, 560);
        text.style.left = `${side}px`;
        text.style.width = `${tw}px`;
        text.style.top = `${Math.max(cTop, cTop + (cBottom - cTop - text.offsetHeight) * 0.3)}px`;
        const x0 = side + tw + vw * 0.04, availW = vw - side - x0, availH = cBottom - cTop;
        const w = Math.min(availW, availH * COLLAGE_ASPECT);
        const h = w / COLLAGE_ASPECT;
        Object.assign(collage.style, { left: `${vw - side - w}px`, top: `${cTop + (availH - h) / 2}px`, width: `${w}px`, height: `${h}px` });
      }
      L = { vw, vh, cw, ch, gap, bh, bw: banner.offsetWidth, s, top0, top1 };
      shown = ""; // force a redraw
    }

    let target = 0, progress = 0, shown = "";
    function readScroll() {
      const range = section.offsetHeight - stage.clientHeight;
      target = -section.getBoundingClientRect().top / range;
    }

    function draw(p: number) {
      const { vw, cw, ch, gap, s, top0, top1 } = L;
      const t1 = seg(p, P.ride0, P.ride1); // steady pedalling, no easing
      const t2 = easeInOut(seg(p, P.rise0, P.rise1));
      const sc = lerp(1, s, t2);
      const top = lerp(top0, top1, t2);

      const te = easeInOut(seg(p, P.exit0, P.exit1));

      // cyclist: left edge off screen → right edge 5% from the right, then it stays anchored there while it shrinks,
      // and with the last sticker it rides off to the right
      const xStart = -cw * 1.05, xEnd = vw * 0.95 - cw;
      const xRide = lerp(xStart, xEnd, t1);
      const exitDx = te * (vw * 0.05 + cw * s * 1.1);
      const rx = t1 < 1 ? xRide : vw * 0.95 - cw * sc + exitDx;
      rider.style.transform = `translate3d(${rx}px,${top}px,0) scale(${sc})`;

      // banner: comes from the right, its left edge ends 5% from the left, then it slides off to the left
      const bx = lerp(vw * 1.02, vw * 0.05, t1) - te * (vw * 0.05 + L.bw * s * 1.05);
      banner.style.transform = `translate3d(${bx}px,${top + (ch + gap) * sc}px,0) scale(${sc})`;

      // distance ridden, in body-image pixels: turns the wheels and steps the pedals
      const dist = ((xRide - xStart) * RIDER.w) / cw + (exitDx * RIDER.w) / (cw * s);
      const deg = ((dist / TYRE_R) * 180) / Math.PI;
      for (const w of wheels) w.style.transform = `rotate(${deg}deg)`;
      const f = Math.floor(dist / (RIDER.w * STEP)) % RIDER.frames;
      if (f !== frame) {
        bodies.forEach((b) => (b.style.visibility = Number(b.dataset.frame) === f ? "visible" : "hidden"));
        frame = f;
      }

      // text lines come in one after the other
      lines.forEach((el, i) => {
        const t = easeOut(seg(p, P.text0 + i * 0.025, P.text0 + i * 0.025 + (P.text1 - P.text0) * 0.6));
        el.style.opacity = `${t}`;
        el.style.transform = `translate3d(0,${(1 - t) * 28}px,0)`;
      });
      text.style.pointerEvents = p > P.text1 - 0.02 ? "auto" : "none";

      // "scroll ↓" stays until the section has reached its final picture
      hint.style.opacity = `${1 - seg(p, P.exit1 - 0.03, P.exit1)}`;

      // stickers get slapped onto the wall: big and tilted, then pressed flat
      stickers.forEach((el, i) => {
        const a = P.stick0 + i * P.stickStep;
        const t = seg(p, a, a + P.stickLen);
        const r = STICKERS[i].r;
        el.style.opacity = `${Math.min(1, t * 4)}`;
        el.style.transform = `translate3d(0,${(1 - easeOut(t)) * -30}px,0) rotate(${r + (1 - t) * (i % 2 ? 9 : -9)}deg) scale(${lerp(1.3, 1, backOut(t))})`;
      });
    }

    let raf = 0, last = 0, running = false;
    function loop(now: number) {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      progress = reduce ? target : progress + (target - progress) * Math.min(1, dt * 9);
      if (Math.abs(target - progress) < 0.0002) progress = target;
      const key = `${progress.toFixed(5)}`;
      if (key !== shown) {
        shown = key;
        draw(progress);
      }
      raf = running ? requestAnimationFrame(loop) : 0;
    }
    function start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    }

    fit();
    readScroll();
    progress = target;
    draw(progress);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) start();
      else {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(section);
    const onResize = () => {
      fit();
      readScroll();
    };
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section id="join" ref={sectionRef} className="relative h-[480vh] bg-white" aria-label="Wie du Teil der NOSO Community wirst">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* the cyclist */}
        <div ref={riderRef} className="absolute left-0 top-0 origin-top-left drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)] will-change-transform" aria-hidden>
          <div className="relative w-full" style={{ aspectRatio: `${RIDER.w} / ${RIDER.h}` }}>
            {layerFrames("far")}
            {(["rear", "front"] as const).map((k) => (
              // eslint-disable-next-line @next/next/no-img-element -- sticker layer, rotated every frame
              <img
                key={k}
                data-wheel
                src="/friends/rider/wheel.webp"
                alt=""
                className="absolute will-change-transform"
                style={{
                  width: `${(RIDER.wheel / RIDER.w) * 100}%`,
                  left: `${((RIDER[k][0] - RIDER.wheel / 2) / RIDER.w) * 100}%`,
                  top: `${((RIDER[k][1] - RIDER.wheel / 2) / RIDER.h) * 100}%`,
                }}
              />
            ))}
            {layerFrames("bike")}
            {layerFrames("rider")}
          </div>
        </div>

        {/* the banner, riding the other way */}
        <div
          ref={bannerRef}
          className={`${anton.className} absolute left-0 top-0 origin-top-left whitespace-nowrap bg-black px-[0.45em] py-[0.12em] uppercase leading-[1.15] text-white will-change-transform`}
        >
          Wird au du Teil vode Community
        </div>

        {/* text */}
        <div ref={textRef} className="pointer-events-none absolute text-black">
          <p data-line className="font-salted -rotate-2 text-2xl text-[var(--accent)] opacity-0 sm:text-3xl">
            vo Fründe für Fründe
          </p>
          <h2 data-line className={`${anton.className} mt-2 text-[clamp(2rem,4.4vw,4.2rem)] uppercase leading-[0.95] opacity-0`}>
            Bstelle chasch nume öbis, wenn en Teil vo NOSO bisch.
          </h2>
          <p data-line className="mt-5 text-[clamp(1.05rem,1.5vw,1.4rem)] leading-snug opacity-0">
            Chum mit uf de nöchsti Group Ride am <strong className="whitespace-nowrap">{date}</strong>.
          </p>
          <p data-line className="mt-3 text-[clamp(1.05rem,1.5vw,1.4rem)] leading-snug opacity-0">
            Du kennsch öber vo{" "}
            {/* eslint-disable-next-line @next/next/no-img-element -- inline wordmark, sized by the text */}
            <img src="/brand/noso-logo-black.svg" alt="NOSO" className="-ml-[0.12em] -mr-[0.3em] inline-block h-[1.3em] w-auto align-[-0.38em]" />?
            Frög für eh Ihladig.
          </p>
          <div data-line className="mt-6 flex flex-wrap gap-3 opacity-0">
            <a href="#kalender" className="pointer-events-auto rounded-full bg-black px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-white hover:opacity-80">
              Zum Kalender
            </a>
            <Link href="/join" className="pointer-events-auto rounded-full border border-black/30 px-6 py-2.5 text-sm font-bold uppercase tracking-wide hover:border-black">
              Ich ha en Ihladigscode
            </Link>
          </div>
        </div>

        {/* hint: keep scrolling until the section is done (like the hero) */}
        <div
          ref={hintRef}
          aria-hidden
          className="font-salted pointer-events-none absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/85 px-4 py-1.5 text-lg text-black shadow-sm backdrop-blur"
        >
          scroll ↓
        </div>
        {/* sticker wall */}
        <div ref={collageRef} className="pointer-events-none absolute">
          {STICKERS.map((s) => (
            <div
              key={s.src}
              data-sticker
              className="absolute opacity-0 will-change-transform"
              style={{ left: `${s.l}%`, top: `${s.t}%`, height: `${s.h}%`, aspectRatio: `${s.w} / ${STICKER_H}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static cut-outs, sized by the wall */}
              <img
                src={s.src}
                alt={s.alt}
                width={s.w}
                height={STICKER_H}
                loading="lazy"
                className="block h-full w-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.22)]"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
