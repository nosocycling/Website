"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createFlipbook, type Flipbook as Book, type FlipbookState } from "./flipbook-scene";

/**
 * The NOSO magazine as a 3D flipbook: side arrows, a toolbar (page counter, thumbnails, zoom, fullscreen, share),
 * click or drag a page to turn it, arrow keys to leaf through.
 * The canvas is transparent: put a background (video, photo) behind it.
 */
export function Flipbook({ pages, className = "" }: { pages: string[]; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bookRef = useRef<Book | null>(null);
  const [state, setState] = useState<FlipbookState | null>(null);
  const [thumbs, setThumbs] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const book = createFlipbook(canvasRef.current!, pages, setState);
    bookRef.current = book;
    const fit = () => book.resize(wrap.clientWidth, wrap.clientHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      book.dispose();
      bookRef.current = null;
    };
  }, [pages]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === "ArrowRight") bookRef.current?.next();
    if (e.key === "ArrowLeft") bookRef.current?.prev();
    if (e.key === "Escape") setThumbs(false);
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const s = state;
  const canPrev = !!s && s.sheet > 0;
  const canNext = !!s && s.sheet < s.sheets;

  const fullscreen = () => {
    const el = wrapRef.current!;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: "NOSO Magazin", url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  // thumbnails grouped like the book: cover, then spreads, then back cover
  const spreads: number[][] = [[0]];
  for (let i = 1; i < pages.length; i += 2) spreads.push(i + 1 < pages.length ? [i, i + 1] : [i]);

  return (
    <div ref={wrapRef} className={`relative select-none overflow-hidden ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      <NavArrow side="left" disabled={!canPrev} onClick={() => bookRef.current?.prev()} />
      <NavArrow side="right" disabled={!canNext} onClick={() => bookRef.current?.next()} />

      {/* toolbar */}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center overflow-hidden rounded-lg bg-white/95 text-neutral-600 shadow-[0_4px_18px_rgba(0,0,0,.16)] backdrop-blur">
        <span className="min-w-14 bg-neutral-100 px-3 py-2.5 text-center text-xs tabular-nums">
          {s ? `${s.label}/${s.pages}` : "…"}
        </span>
        <ToolBtn label="Übersicht" active={thumbs} onClick={() => setThumbs((v) => !v)}>
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
        </ToolBtn>
        <ToolBtn label="Vergrössern" disabled={!!s && s.zoom >= 2.2} onClick={() => bookRef.current?.zoom(1)}>
          <circle cx="12" cy="12" r="8.5" fill="none" strokeWidth="1.8" />
          <path d="M12 8v8M8 12h8" fill="none" strokeWidth="1.8" />
        </ToolBtn>
        <ToolBtn label="Verkleinern" disabled={!s || s.zoom <= 1} onClick={() => bookRef.current?.zoom(-1)}>
          <circle cx="12" cy="12" r="8.5" fill="none" strokeWidth="1.8" />
          <path d="M8 12h8" fill="none" strokeWidth="1.8" />
        </ToolBtn>
        <ToolBtn label="Vollbild" onClick={fullscreen}>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" strokeWidth="1.8" />
        </ToolBtn>
        <ToolBtn label={copied ? "Link kopiert" : "Teilen"} onClick={share}>
          <circle cx="17.5" cy="6" r="2.6" />
          <circle cx="6.5" cy="12" r="2.6" />
          <circle cx="17.5" cy="18" r="2.6" />
          <path d="M8.8 10.8l6.4-3.6M8.8 13.2l6.4 3.6" fill="none" strokeWidth="1.8" />
        </ToolBtn>
      </div>
      {copied && <span className="absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full bg-black/80 px-3 py-1 text-xs text-white">Link kopiert</span>}

      {/* thumbnail overview */}
      {thumbs && (
        <div className="absolute inset-y-0 left-0 z-10 w-[min(320px,80vw)] overflow-y-auto bg-white/95 p-4 shadow-xl backdrop-blur">
          <div className="mb-3 flex items-center justify-between text-sm font-semibold text-neutral-700">
            Übersicht
            <button className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100" onClick={() => setThumbs(false)} aria-label="Schliessen">
              ✕
            </button>
          </div>
          <div className="grid gap-3">
            {spreads.map((sp, i) => (
              <button
                key={i}
                onClick={() => {
                  bookRef.current?.goTo(i);
                  setThumbs(false);
                }}
                className={`flex justify-center gap-px rounded-md p-2 hover:bg-neutral-100 ${s?.sheet === i ? "bg-neutral-100 ring-1 ring-neutral-300" : ""}`}
              >
                {sp.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p} src={pages[p]} alt={`Seite ${p + 1}`} className="aspect-[1/1.36] w-[45%] object-cover shadow-sm" />
                ))}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NavArrow({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      aria-label={side === "left" ? "Zurückblättern" : "Weiterblättern"}
      onClick={onClick}
      disabled={disabled}
      className={`absolute top-1/2 ${side === "left" ? "left-2" : "right-2"} -translate-y-1/2 p-3 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,.5)] transition-opacity hover:scale-110 disabled:pointer-events-none disabled:opacity-0`}
    >
      <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={side === "left" ? "M15 4l-8 8 8 8" : "M9 4l8 8-8 8"} />
      </svg>
    </button>
  );
}

function ToolBtn({ label, onClick, disabled, active, children }: { label: string; onClick: () => void; disabled?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`px-2.5 py-2 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-35 ${active ? "bg-neutral-100 text-neutral-900" : ""}`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" stroke="currentColor">
        {children}
      </svg>
    </button>
  );
}
