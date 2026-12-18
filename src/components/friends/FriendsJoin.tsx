"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { anton } from "../brochure/fonts";

/*
 * "Become a friend": the black banner as the heading, the text on the left and the riders of the shooting
 * stuck to the wall on the right like stickers. No scroll show any more (the rider now comes at the end of
 * the page, EndRide): you land straight on the content. When the section comes into view the stickers
 * get slapped onto the wall one after the other (CSS, see .sticker-slap in globals.css).
 */

const STICKERS = [
  { src: "/friends/friend-1.webp", alt: "NOSO Fahrer trinkt aus der Flasche", w: 624, l: 0, t: 4, h: 60, r: -7 },
  { src: "/friends/friend-3.webp", alt: "NOSO Fahrer in der Weste", w: 628, l: 37, t: 0, h: 56, r: -3 },
  { src: "/friends/friend-2.webp", alt: "NOSO Fahrer isst ein Gummibärchen", w: 629, l: 17, t: 37, h: 62, r: 5 },
  { src: "/friends/friend-5.webp", alt: "NOSO Fahrer mit Bananenschale", w: 505, l: 73, t: 5, h: 58, r: 6 },
  { src: "/friends/friend-4.webp", alt: "NOSO Fahrer streckt eine Banane hin", w: 438, l: 57, t: 38, h: 61, r: -5 },
];
const STICKER_H = 900;

export function FriendsJoin({ date }: { date: ReactNode }) {
  const wallRef = useRef<HTMLDivElement>(null);

  // slap the stickers on once the wall is in view
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          wall.dataset.in = "1";
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(wall);
    return () => io.disconnect();
  }, []);

  return (
    <section id="join" aria-labelledby="join-title" className="scroll-mt-16 overflow-hidden bg-white py-10 sm:py-16">
      <div className="mx-auto max-w-6xl px-5">
        <h2
          id="join-title"
          className={`${anton.className} inline-block -rotate-1 bg-black px-[0.45em] py-[0.12em] text-[clamp(1.6rem,6.5vw,4.25rem)] uppercase leading-[1.15] text-white`}
        >
          Wird au du Teil vode Community
        </h2>

        <div className="mt-10 grid items-center gap-10 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div>
            <p className="font-salted -rotate-2 text-2xl text-[var(--accent)] sm:text-3xl">vo Fründe für Fründe</p>
            <p className={`${anton.className} mt-2 text-[clamp(2rem,4.4vw,3.6rem)] uppercase leading-[1.1]`}>
              Bstelle chasch nume öbis, wenn en Teil vo NOSO bisch.
            </p>
            <p className="mt-5 text-[clamp(1.05rem,1.5vw,1.3rem)] leading-snug">
              Chum mit uf de nöchsti Group Ride am <strong className="whitespace-nowrap">{date}</strong>.
            </p>
            <p className="mt-3 text-[clamp(1.05rem,1.5vw,1.3rem)] leading-snug">
              Du kennsch öber vo{" "}
              {/* eslint-disable-next-line @next/next/no-img-element -- inline wordmark, sized by the text */}
              <img src="/brand/noso-logo-black.svg" alt="NOSO" className="-ml-[0.12em] -mr-[0.3em] inline-block h-[1.3em] w-auto align-[-0.38em]" />?
              Frög für eh Ihladig.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <a href="#kalender" className="btn-hand bg-black px-6 py-2.5 text-white hover:opacity-80">
                Zum Kalender
              </a>
              <Link href="/join" className="btn-hand border-2 border-foreground px-6 py-2">
                Ich ha en Ihladigscode
              </Link>
            </div>
          </div>

          {/* sticker wall */}
          <div ref={wallRef} className="sticker-wall relative mx-auto aspect-[1.45] w-full max-w-2xl">
            {STICKERS.map((s, i) => (
              <div
                key={s.src}
                className="sticker-slap absolute"
                style={
                  {
                    left: `${s.l}%`,
                    top: `${s.t}%`,
                    height: `${s.h}%`,
                    aspectRatio: `${s.w} / ${STICKER_H}`,
                    "--r": `${s.r}deg`,
                    "--r0": `${s.r + (i % 2 ? 9 : -9)}deg`,
                    transitionDelay: `${i * 0.12}s`,
                  } as CSSProperties
                }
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
      </div>
    </section>
  );
}
