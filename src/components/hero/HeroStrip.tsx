"use client";

import { useEffect, useRef, useState } from "react";
import { HERO_STRIP, type StripPhoto } from "@/data/hero-strip";

/*
 * Section 1: a full-screen band of photos that runs past endlessly. It can be grabbed and pulled
 * back and forth (mouse or finger) and is thrown with momentum when let go; afterwards it settles
 * back to its own slow pace. On an upright phone there are two rows running in opposite directions
 * (the same photos in another order, so nothing extra to download); on wide screens one row.
 * Only plain images, no 3D: the first photos load right away, the rest once the page has finished loading.
 */

const SPEED = 34; // px per second a row runs on its own
const EAGER = 3; // photos that load right away (the ones you see first)
const FRICTION = 3.2; // how fast a throw slows down (per second)

/** marks the hero as ready, so the loading screen can go */
function signalReady() {
  if (document.documentElement.dataset.heroReady) return;
  document.documentElement.dataset.heroReady = "1";
  window.dispatchEvent(new Event("noso:hero-ready"));
}

function Band({ photos, direction, loadRest, primary }: { photos: StripPhoto[]; direction: 1 | -1; loadRest: boolean; primary: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);

  // the first photo may already be there before React is (from the cache)
  useEffect(() => {
    if (!primary) return;
    const first = setRef.current?.querySelector("img");
    if (first?.complete && first.naturalWidth) signalReady();
  }, [primary]);

  // motion: own pace + dragging with momentum, wrapped around so it never ends
  useEffect(() => {
    const track = trackRef.current;
    const set = setRef.current;
    if (!track || !set) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = reduced ? 0 : -SPEED * direction;
    let setW = set.offsetWidth;
    let x = 0;
    let v = base; // current velocity, px/s
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let startX = 0;
    let startY = 0;
    let decided: "x" | "y" | null = null;
    let visible = true;
    let raf = 0;
    let prev = performance.now();

    const ro = new ResizeObserver(() => (setW = set.offsetWidth));
    ro.observe(set);
    // no work while the hero is scrolled away
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(track);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (visible || dragging) {
        if (!dragging) {
          v = base + (v - base) * Math.exp(-FRICTION * dt);
          x += v * dt;
        }
        if (setW > 0) x = ((x % setW) + setW) % setW - setW; // keep x in [-setW, 0)
        track.style.transform = `translate3d(${x}px,0,0)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = e.pointerType === "mouse"; // touch: wait until we know it is a sideways swipe
      decided = e.pointerType === "mouse" ? "x" : null;
      startX = lastX = e.clientX;
      startY = e.clientY;
      lastT = e.timeStamp;
      if (dragging) {
        v = 0;
        track.setPointerCapture(e.pointerId);
      }
    };
    const move = (e: PointerEvent) => {
      if (decided === null) {
        if (!startX && !startY) return;
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        decided = dx > dy ? "x" : "y";
        if (decided === "y") return; // the page scrolls, the band keeps running
        dragging = true;
        v = 0;
        lastX = e.clientX;
        lastT = e.timeStamp;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dt = Math.max(1, e.timeStamp - lastT) / 1000;
      x += dx;
      v = 0.8 * (dx / dt) + 0.2 * v;
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (dragging && e.timeStamp - lastT > 90) v = 0; // held still before letting go: no throw
      dragging = false;
      decided = null;
      startX = startY = 0;
    };

    track.addEventListener("pointerdown", down);
    track.addEventListener("pointermove", move, { passive: true });
    track.addEventListener("pointerup", up);
    track.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      track.removeEventListener("pointerdown", down);
      track.removeEventListener("pointermove", move);
      track.removeEventListener("pointerup", up);
      track.removeEventListener("pointercancel", up);
    };
  }, [direction]);

  // two copies of the same photos side by side, so the wrap-around is invisible
  const copy = (n: 0 | 1) => (
    <div ref={n === 0 ? setRef : undefined} className="flex h-full shrink-0 gap-[3px] pr-[3px]">
      {photos.map((p, i) => {
        const eager = i < EAGER;
        const show = eager || loadRest;
        const label = primary && n === 0; // every photo is described once to search engines and screen readers
        return (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP files, srcset by hand
          <img
            key={`${n}-${p.file}`}
            src={show ? `/hero-strip/${p.file}-840.webp` : undefined}
            srcSet={show ? `/hero-strip/${p.file}-480.webp 480w, /hero-strip/${p.file}-840.webp 840w` : undefined}
            sizes="(orientation: portrait) 38svh, 75svh"
            alt={label ? p.alt : ""}
            aria-hidden={label ? undefined : true}
            width={840}
            height={1120}
            draggable={false}
            fetchPriority={primary && n === 0 && i === 0 ? "high" : undefined}
            onLoad={primary && n === 0 && i === 0 ? signalReady : undefined}
            className="h-full w-auto shrink-0 select-none bg-neutral-200 object-cover"
            style={{ aspectRatio: "3 / 4" }}
          />
        );
      })}
    </div>
  );

  return (
    <div ref={trackRef} className="flex h-full w-max cursor-grab touch-pan-y will-change-transform active:cursor-grabbing">
      {copy(0)}
      {copy(1)}
    </div>
  );
}

export function HeroStrip() {
  const [loadRest, setLoadRest] = useState(false);

  // the photos further along the band only once everything else is there
  useEffect(() => {
    const go = () => setLoadRest(true);
    if (document.readyState === "complete") queueMicrotask(go);
    else window.addEventListener("load", go, { once: true });
    const t = window.setTimeout(go, 3500);
    return () => {
      window.removeEventListener("load", go);
      window.clearTimeout(t);
    };
  }, []);

  // second row: same photos, shifted by half, so the two rows never show the same photo side by side
  const half = Math.floor(HERO_STRIP.length / 2);
  const shifted = [...HERO_STRIP.slice(half), ...HERO_STRIP.slice(0, half)];

  return (
    <section aria-label="NOSO Kits im Einsatz" className="relative flex h-svh flex-col gap-[3px] overflow-hidden bg-neutral-100">
      <div className="min-h-0 flex-1">
        <Band photos={HERO_STRIP} direction={1} loadRest={loadRest} primary />
      </div>
      <div className="hidden min-h-0 flex-1 portrait:block">
        <Band photos={shifted} direction={-1} loadRest={loadRest} primary={false} />
      </div>

      {/* hint that the page goes on below */}
      <a
        href="#vision"
        className="font-salted absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-4 py-1.5 text-lg text-black shadow-sm backdrop-blur"
      >
        scroll ↓
      </a>
    </section>
  );
}
