"use client";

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
        className="relative mx-auto flex max-w-5xl gap-2 overflow-x-auto px-5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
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
