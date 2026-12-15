"use client";

import { useEffect, useRef, useState } from "react";
import { COLORS, type Color } from "@/data/lookbook";

/*
 * The sticky row of kit names on the lookbook. While you scroll, the kit you are looking at is
 * highlighted and its name slides into the middle of the row, so the row always shows where you are.
 * At its left end, always in reach: the filter (slider icon). It opens a panel with the colours; picking one
 * hides the kits without it (the articles on the page and their names in the row).
 */

type Kit = { slug: string; name: string; colors: Color[] };

function SliderIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2.2" />
      <circle cx="9" cy="17" r="2.2" />
    </svg>
  );
}

export function KitNav({ kits }: { kits: Kit[] }) {
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<Color | null>(null);

  const shown = color ? kits.filter((k) => k.colors.includes(color)) : kits;

  // filter: hide the kits on the page that do not have the colour
  useEffect(() => {
    for (const k of kits) {
      const el = document.getElementById(k.slug);
      if (el) el.hidden = !!color && !k.colors.includes(color);
    }
  }, [color, kits]);

  // close the panel with Escape or a tap outside
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const tap = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", tap);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", tap);
    };
  }, [open]);

  // which kit is on screen: the last visible one whose top has passed a line just below the sticky row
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
        if (el && !el.hidden && el.getBoundingClientRect().top <= line) current = k.slug;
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
  }, [kits, color]);

  // bring the active name into the middle of the row
  useEffect(() => {
    const list = listRef.current;
    if (!list || !active) return;
    const chip = list.querySelector<HTMLElement>(`[data-slug="${active}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  const pick = (c: Color | null) => {
    setColor(c);
    setOpen(false);
    // back to the first kit that is left
    const first = document.getElementById((c ? kits.find((k) => k.colors.includes(c)) : kits[0])?.slug ?? "");
    first?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const current = COLORS.find((c) => c.id === color);

  return (
    <nav
      ref={navRef}
      aria-label="Kits"
      className="sticky top-[calc(var(--header-h)+env(safe-area-inset-top))] z-40 mt-8 border-y border-foreground/10 bg-white/85 backdrop-blur-xl"
    >
      <ul
        ref={listRef}
        className="relative mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto py-2.5 pr-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* filter: first item of the row, sticks to the left edge so it is always in reach */}
        <li className="sticky left-0 z-10 shrink-0 bg-white py-0.5 pl-3 pr-1.5 shadow-[10px_0_10px_-6px_white] xl:pl-0">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="kit-filter"
            aria-label={current ? `Filter: ${current.label}` : "Nach Farbe filtern"}
            className={`relative flex h-8 items-center gap-1.5 rounded-full border px-2.5 ${
              open || current ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15 bg-white"
            }`}
          >
            <SliderIcon />
            {current && (
              <span aria-hidden className="h-3 w-3 rounded-full ring-1 ring-white/70" style={{ background: current.swatch }} />
            )}
          </button>
        </li>
        {shown.map((k) => {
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

      {/* the filter panel, right under the row */}
      <div
        id="kit-filter"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-foreground/10 bg-white/95 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl"
      >
        <div className="mx-auto max-w-5xl px-5 py-4 xl:px-0">
          <p className="font-salted -rotate-1 text-lg text-[var(--accent)]">weli farb?</p>
          <div role="group" aria-label="Farbe" className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!color}
              onClick={() => pick(null)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide ${
                !color ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15 hover:border-foreground"
              }`}
            >
              Alli ({kits.length})
            </button>
            {COLORS.map((c) => {
              const n = kits.filter((k) => k.colors.includes(c.id)).length;
              const on = color === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(c.id)}
                  className={`flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs font-bold uppercase tracking-wide ${
                    on ? "border-neutral-950 bg-neutral-950 text-white" : "border-foreground/15 hover:border-foreground"
                  }`}
                >
                  <span aria-hidden className="h-5 w-5 rounded-full ring-1 ring-black/15" style={{ background: c.swatch }} />
                  {c.label}
                  <span className={on ? "text-white/60" : "text-foreground/40"}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
