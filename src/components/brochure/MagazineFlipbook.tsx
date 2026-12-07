"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { RefObject } from "react";
import { Flipbook } from "@/components/flipbook/Flipbook";
import type { Flipbook as Book, FlipbookView, PageSource } from "@/components/flipbook/flipbook-scene";
import { spreadLayout } from "./table-scene";
import { pagePicture, type MagazinePage } from "./pages";
import { anton } from "./fonts";

// the pictures of the pages are 2:3
const PAGE_ASPECT = 1.5;
const COVER = "/brochure/noso-cover.jpg";
// exactly as tall as the live 3D brochure ends up, so the book takes over from it seamlessly
const pageOnScreen = (w: number, h: number) => spreadLayout(w, h).pageH;

/**
 * The NOSO catalogue as the 3D flipbook (components/flipbook), lying flat exactly where the 3D brochure ends.
 * The pages are written in HTML (pages.tsx) and photographed once into public/brochure/pages
 * by scripts/render_magazine_pages.py: run it again after changing a page.
 * Its pages are the same pictures as inside the 3D brochure (pagePicture), so the hand-over is invisible.
 * Book order: front cover, the magazine's pages, a blank inside back cover, and the magazine's last page as the back cover.
 * While the book lies still, the real HTML pages lie exactly over the pictures: sharp text, and their links work.
 * Only while a page turns (or is dragged) do you see the pictures, bending in 3D.
 * The main links also sit right below the book.
 */
export function MagazineFlipbook({ pages, bookRef }: { pages: MagazinePage[]; bookRef?: RefObject<Book | null> }) {
  const inner = pages.length - 1; // all but the last page are inside pages
  const bookIndex = (i: number) => (i < inner ? i + 1 : inner + 2);
  const [srcs] = useState<PageSource[]>(() => {
    const s: PageSource[] = Array.from({ length: inner + 3 }, () => "");
    s[0] = COVER;
    for (let i = 0; i < pages.length; i++) s[bookIndex(i)] = pagePicture(i);
    return s;
  });

  // which book pages are visible and where, while the book is still (else none: the pictures show)
  const [view, setView] = useState<FlipbookView>({ still: false, pages: [] });
  // the page size last seen, so hidden pages stay mounted (and loaded) while a page turns
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null);
  const onView = (v: FlipbookView) => {
    setView(v);
    const p = v.pages[0];
    if (p) setPageSize((old) => (old && Math.abs(old.w - p.w) < 0.5 && Math.abs(old.h - p.h) < 0.5 ? old : { w: p.w, h: p.h }));
  };

  // the links sit just below the open book (which is centred, pageOnScreen high), always fully on screen
  const boxRef = useRef<HTMLDivElement>(null);
  const [navTop, setNavTop] = useState<number | null>(null);
  useEffect(() => {
    const box = boxRef.current!;
    const place = () => {
      const w = box.clientWidth, h = box.clientHeight;
      setNavTop(Math.min(h / 2 + pageOnScreen(w, h) / 2 + 14, h - 44));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <>
      <div ref={boxRef} className="absolute inset-0">
        <Flipbook pages={srcs} aspect={PAGE_ASPECT} cover="soft" tilt={0} pageHeight={pageOnScreen} start={1} toolbar={false} onView={onView} apiRef={bookRef} className="h-full w-full" />
        <div data-sharp-pages className="pointer-events-none absolute inset-0 [&_a]:pointer-events-auto">
          {Array.from({ length: srcs.length }, (_, b) => {
            const at = view.pages.find((p) => p.page === b);
            return (
              <SharpPage
                key={b}
                book={b}
                last={srcs.length - 1}
                at={at ?? (pageSize ? { ...pageSize, x: 0, y: 0 } : null)}
                shown={!!at}
              >
                {b === 0 ? null : b <= inner ? pages[b - 1].node : b === inner + 2 ? pages[inner].node : null}
              </SharpPage>
            );
          })}
        </div>
      </div>

      {/* the links of the pages (the 3D pages are pictures) */}
      <nav
        className={`${anton.className} absolute left-1/2 flex -translate-x-1/2 gap-2 whitespace-nowrap text-xs tracking-wide`}
        style={{ top: navTop ?? undefined, visibility: navTop === null ? "hidden" : undefined }}
      >
        <Link href="/rides" className="rounded-full bg-white/90 px-4 py-2 text-black shadow hover:bg-white">RIDES</Link>
        <Link href="/join" className="rounded-full bg-white/90 px-4 py-2 text-black shadow hover:bg-white">CODE EINLÖSEN</Link>
        <Link href="/members/kit-builder" className="rounded-full bg-black px-4 py-2 text-white shadow hover:opacity-85">KIT BUILDER →</Link>
      </nav>
    </>
  );
}

/**
 * One page of the book as HTML, laid exactly over its picture. All pages stay mounted (hidden when not shown),
 * so their pictures and fonts are ready the moment the book comes to rest.
 */
function SharpPage({ book, last, at, shown, children }: { book: number; last: number; at: { x: number; y: number; w: number; h: number } | null; shown: boolean; children: ReactNode }) {
  if (!at) return null;
  // as on the textures (flipbook-scene): paper shades into the binding, except on the outside of the covers
  const spine = book === 0 || book === last ? null : book % 2 ? "right" : "left";
  return (
    <div
      aria-hidden={!shown}
      className="absolute overflow-hidden"
      style={{
        left: at.x,
        top: at.y,
        width: at.w,
        height: at.h,
        containerType: "size",
        background: "#fbfaf6",
        visibility: shown ? "visible" : "hidden",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the cover photo, at the page's exact size */}
      {book === 0 ? <img src={COVER} alt="" className="absolute inset-0 h-full w-full object-cover" /> : children}
      {/* the book's light and sheen on the paper (measured on the 3D pages), so the switch to them never shows */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "rgba(110,110,110,.08)" }} />
      {spine && (
        <div
          className="pointer-events-none absolute inset-y-0 w-[12%]"
          style={{
            [spine]: 0,
            background: `linear-gradient(to ${spine === "left" ? "right" : "left"}, rgba(0,0,0,.28), rgba(0,0,0,.09) 25%, rgba(0,0,0,0))`,
          }}
        />
      )}
    </div>
  );
}
