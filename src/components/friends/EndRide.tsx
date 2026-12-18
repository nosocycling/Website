"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { anton } from "../brochure/fonts";
import { RIDER, RiderSticker, riderDriver } from "./rider";

/*
 * The end of the home page, under the calendar. Scrolling on, the cyclist rides in from the left while the black
 * banner "Du bisch am Endi vo de Siite aacho" slides in from the right under him; both keep going until they are off
 * screen. Scrolling further, the cyclist comes back from the right (mirrored), stops at the left edge and looks out
 * of the screen; above him "Immer no da? Lueg lieber eusi Kits ah.", under him a button to the lookbook.
 */

// scroll progress (0 = section pinned, 1 = end of the section); negative while it is still scrolling into view
const P = {
  in0: -0.15, in1: 0.2, // cyclist and banner ride in and meet
  out0: 0.27, out1: 0.45, // ...and leave the screen (cyclist right, banner left)
  back0: 0.52, back1: 0.78, // cyclist rides back in from the right and stops at the left edge
  text0: 0.78, text1: 0.86, // the line above him
  btn0: 0.86, btn1: 0.96, // the lookbook button under him
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const backOut = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

export function EndRide() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const riderRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const btnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!, stage = stageRef.current!;
    const rider = riderRef.current!, flip = flipRef.current!, banner = bannerRef.current!;
    const text = textRef.current!, btn = btnRef.current!;
    const ride = riderDriver(rider);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let L = { vw: 1, vh: 1, cw: 1, ch: 1, gap: 0, top: 0, bw: 1, top2: 0, textH: 0 };

    function fit() {
      const vw = stage.clientWidth, vh = stage.clientHeight;
      const mobile = vw < 768;
      const cw = Math.min(vw * (mobile ? 0.5 : 0.25), vh * 0.34);
      const ch = (cw * RIDER.h) / RIDER.w;
      rider.style.width = `${cw}px`;

      // banner: as big as it can be while it still fits into 90% of the width
      let fs = mobile ? vw * 0.08 : Math.min(vw * 0.05, vh * 0.085);
      banner.style.fontSize = `${fs}px`;
      if (banner.offsetWidth > vw * 0.9) {
        fs *= (vw * 0.9) / banner.offsetWidth;
        banner.style.fontSize = `${fs}px`;
      }
      const gap = ch * 0.02;
      const top = Math.max(vh * 0.08, (vh - (ch + gap + banner.offsetHeight)) / 2);

      // second part: line above the cyclist, cyclist at the left edge, button under him
      text.style.width = `${Math.min(vw * 0.9, 640)}px`;
      const textH = text.offsetHeight;
      const g = vh * 0.03;
      const block = textH + g + ch + g + btn.offsetHeight;
      const top2 = Math.max(vh * 0.1, (vh - block) / 2 + vh * 0.03);
      text.style.top = `${top2}px`;
      btn.style.top = `${top2 + textH + g + ch + g}px`;
      L = { vw, vh, cw, ch, gap, top, bw: banner.offsetWidth, top2, textH };
      shown = "";
    }

    let target = 0, progress = 0, shown = "";
    function readScroll() {
      const range = section.offsetHeight - stage.clientHeight;
      target = -section.getBoundingClientRect().top / range;
    }

    function draw(p: number) {
      const { vw, vh, cw, ch, gap, top, bw, top2, textH } = L;
      const tIn = seg(p, P.in0, P.in1); // steady pedalling, no easing
      const tOut = seg(p, P.out0, P.out1);
      const tBack = easeOut(seg(p, P.back0, P.back1)); // brakes at the end

      // cyclist, part 1: in from the left until his right edge sits 5% from the right, then on off screen
      const xStart = -cw * 1.05, xMeet = vw * 0.95 - cw, xGone = vw * 1.05;
      const x1 = tOut > 0 ? lerp(xMeet, xGone, tOut) : lerp(xStart, xMeet, tIn);
      // part 2: back from the right, facing left, stops at the left edge
      const xStop = vw * 0.03;
      const x2 = lerp(xGone, xStop, tBack);
      const back = p >= P.back0;
      const x = back ? x2 : x1;
      const y = back ? top2 + textH + vh * 0.03 : top;
      rider.style.transform = `translate3d(${x}px,${y}px,0)`;
      flip.style.transform = back ? "scaleX(-1)" : "";
      // distance ridden, always growing, so wheels and pedals keep turning forwards
      const dist = back ? (xGone - xStart) + (xGone - x2) : x1 - xStart;
      ride((dist * RIDER.w) / cw);

      // banner: in from the right (left edge ends 5% from the left), then out on the left
      const bx = tOut > 0 ? lerp(vw * 0.05, -bw - vw * 0.05, tOut) : lerp(vw * 1.02, vw * 0.05, tIn);
      banner.style.transform = `translate3d(${bx}px,${top + ch + gap}px,0)`;

      // the line above him and the button under him
      const t = seg(p, P.text0, P.text1);
      text.style.opacity = `${t}`;
      text.style.transform = `translateY(${(1 - easeOut(t)) * 16}px) rotate(-2deg)`;
      const b = seg(p, P.btn0, P.btn1);
      btn.style.opacity = `${Math.min(1, b * 3)}`;
      btn.style.transform = `scale(${b ? lerp(0.2, 1, backOut(b)) : 0.2}) rotate(${(1 - b) * -8}deg)`;
      btn.style.pointerEvents = b > 0.8 ? "auto" : "none";
    }

    let raf = 0, last = 0, running = false;
    function loop(now: number) {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      progress = reduce ? target : progress + (target - progress) * Math.min(1, dt * 9);
      if (Math.abs(target - progress) < 0.0002) progress = target;
      const key = progress.toFixed(5);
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
    <section ref={sectionRef} className="relative h-[420vh] bg-white" aria-label="Ende der Seite">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={riderRef} className="absolute left-0 top-0 drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)] will-change-transform" aria-hidden>
          <div ref={flipRef}>
            <RiderSticker />
          </div>
        </div>

        <div
          ref={bannerRef}
          className={`${anton.className} absolute left-0 top-0 whitespace-nowrap bg-black px-[0.45em] py-[0.12em] uppercase leading-[1.15] text-white will-change-transform`}
        >
          Du bisch am Endi vo de Siite aacho
        </div>

        {/* when he is back: the line above him, the lookbook button under him */}
        <p
          ref={textRef}
          className="font-salted absolute left-[5vw] top-0 origin-left text-[clamp(2.2rem,9vw,4.5rem)] leading-[1] text-black opacity-0"
        >
          Immer no da? Lueg lieber eusi Kits ah.
        </p>
        <div ref={btnRef} className="absolute left-[5vw] top-0 origin-left opacity-0" style={{ transform: "scale(0.2)" }}>
          <Link
            href="/lookbook"
            className="flex items-center justify-center whitespace-nowrap rounded-full bg-[var(--accent)] px-9 py-4 text-black"
          >
            <span className="font-salted text-4xl leading-none sm:text-5xl">Zum Lookbook</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
