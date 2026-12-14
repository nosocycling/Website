"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/*
 * The sticky row of kit names on the lookbook. While you scroll, the kit you are looking at is
 * highlighted and its name slides into the middle of the row, so the row always shows where you are.
 */

type Kit = { slug: string; name: string };

export function KitNav({ kits }: { kits: Kit[] }) {
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);

  // which kit is on screen: the last one whose top has passed a line just below the sticky row
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const nav = navRef.current;
      if (!nav) return;
      const line = nav.getBoundingClientRect().bottom + window.innerHeight * 0.25;
      let current: string | null = null;
      for (const k of kits) {
        const el = document.getElementById(k.slug);
        if (el && el.getBoundingClientRect().top <= line) current = k.slug;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [kits]);

  // bring the active name into the middle of the row
  useEffect(() => {
    const list = listRef.current;
    if (!list || !active) return;
    const chip = list.querySelector<HTMLElement>(`[data-slug="${active}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  return (
    <nav
      ref={navRef}
      aria-label="Kits"
      className="sticky top-[calc(var(--header-h)+env(safe-area-inset-top))] z-40 mt-8 border-y border-foreground/10 bg-white/85 backdrop-blur-xl"
    >
      <ul
        ref={listRef}
        className="relative mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto py-2.5 pl-0 pr-5 md:pl-36 xl:pl-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* phone: back arrow as the first item of the row, so it stays reachable without taking space */}
        <li className="sticky left-0 z-10 shrink-0 bg-white py-0.5 pl-3 pr-1.5 shadow-[10px_0_10px_-6px_white] md:hidden">
          <Link href="/" aria-label="Zrugg zur Startseite" className="grid h-8 w-8 place-items-center rounded-full border border-foreground/15 bg-white">
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
          </Link>
        </li>
        {kits.map((k) => {
          const on = k.slug === active;
          return (
            <li key={k.slug} data-slug={k.slug} className="shrink-0">
              <a
                href={`#${k.slug}`}
                aria-current={on ? "location" : undefined}
                className={`block rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                  on ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15 hover:border-foreground"
                }`}
              >
                {k.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
