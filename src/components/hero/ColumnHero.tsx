"use client";

import Image from "next/image";
import { Gochi_Hand } from "next/font/google";
import { useLayoutEffect, useRef, useState } from "react";
import { NosoLettering } from "./NosoLettering";
import { createColumnScene, type ColumnView } from "./column-scene";

const gochi = Gochi_Hand({ weight: "400", subsets: ["latin"], display: "swap" });

// Angle chosen in the column studio (public/studio/index.html → "Winkel kopieren").
// The background photo was generated from the same angle, so both layers line up.
const VIEW: ColumnView = { orbit: -22, dist: 1.9, camH: 0.57, tgtH: 1.65, shift: 1.44, lens: 10, roll: 18, spin: 184, rows: 3 };
const PHOTO_ASPECT = 1.5; // public/hero/bahnhofstrasse-2.jpg is 3:2
const OVERHANG = 0.14; // how far below the photo the column canvas reaches (share of the photo height)
const FADE = 0.09; // the overhanging base fades out over this share of the photo height
const fadeMask = `linear-gradient(to bottom, #000 ${((1 + OVERHANG - FADE) / (1 + OVERHANG)) * 100}%, transparent)`;
const POSTERS = Array.from({ length: 18 }, (_, i) => `/studio/posters/p${String(i + 1).padStart(2, "0")}.jpg`);

type Frame = { left: number; top: number; width: number; height: number };

// Where the 3:2 photo sits so it covers the hero. On narrow screens it is shifted so the column stays in view.
function coverFrame(vw: number, vh: number): Frame {
  const width = Math.max(vw, vh * PHOTO_ASPECT);
  const height = width / PHOTO_ASPECT;
  const left = width > vw ? Math.min(0, Math.max(vw - width, vw * 0.7 - width * 0.72)) : 0;
  return { left, top: (vh - height) / 2, width, height };
}

export function ColumnHero() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);

  useLayoutEffect(() => {
    const hero = heroRef.current!;
    const canvas = canvasRef.current!;
    const scene = createColumnScene(canvas, VIEW, POSTERS);
    const fit = () => {
      const f = coverFrame(hero.clientWidth, hero.clientHeight);
      setFrame(f);
      const canvasH = f.height * (1 + OVERHANG);
      scene.resize({ frameW: f.width, frameH: f.height, canvasH }, f.width, canvasH);
    };
    fit();
    scene.start();
    const ro = new ResizeObserver(fit);
    ro.observe(hero);
    return () => {
      ro.disconnect();
      scene.dispose();
    };
  }, []);

  const rect = frame
    ? { left: frame.left, top: frame.top, width: frame.width, height: frame.height }
    : { left: 0, top: 0, width: "100%", height: "100%" };

  return (
    <section ref={heroRef} className="relative z-20 h-[100svh] min-h-[560px] select-none" aria-label="NOSO Cycling">
      {/* black-and-white Bahnhofstrasse, cropped to the hero */}
      <div className="absolute inset-0 overflow-hidden bg-neutral-800">
        <div className="absolute" style={rect}>
          <Image src="/hero/bahnhofstrasse-2.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
          {/* the Lake Wave gradient from the NOSO design files, laid softly over the black-and-white street */}
          <div
            className="absolute inset-0 opacity-55 mix-blend-soft-light"
            style={{ background: "url(/brand/lake-wave.jpg) center / cover" }}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/10 to-transparent" />
      </div>

      {/* the live column; taller than the hero so its base reaches into the next section */}
      <div className="pointer-events-none absolute inset-x-0 top-0" style={{ overflowX: "clip", overflowY: "visible", height: "100%" }}>
        <canvas
          ref={canvasRef}
          className="absolute"
          style={
            frame
              ? { left: frame.left, top: frame.top, width: frame.width, height: frame.height * (1 + OVERHANG), maskImage: fadeMask, WebkitMaskImage: fadeMask }
              : { opacity: 0 }
          }
        />
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-start px-6 pt-[7svh] sm:justify-center sm:px-12 sm:pt-0 lg:px-20">
        <h1 className="w-[min(92vw,46rem)] lg:w-[min(52vw,52rem)]">
          <span className="sr-only">Not for sale. For riders.</span>
          <NosoLettering className="h-auto w-full" lines={["Not for sale.", "For riders."]} />
        </h1>
      </div>

      <p
        className={`${gochi.className} pointer-events-none absolute bottom-[9%] right-[52%] rotate-[-6deg] text-3xl text-white max-md:hidden`}
        style={{ textShadow: "0 2px 6px rgba(0,0,0,.6)" }}
        aria-hidden
      >
        dreh mich! →
      </p>
    </section>
  );
}
