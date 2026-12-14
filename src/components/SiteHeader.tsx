"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** NOSO auf Instagram. BITTE PRÜFEN: Handle vermutet, noch nicht bestätigt */
const INSTAGRAM = "https://www.instagram.com/nosocycling/";

/** Kit-Konfigurator: erst auf true setzen, wenn er live geht (zweiter Schritt). */
const SHOW_CONFIGURATOR = false;

export const navLinks = [
  { href: "/#vision", label: "Wieso?" },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/#kalender", label: "Kalender" },
  ...(SHOW_CONFIGURATOR ? [{ href: "/konfigurator", label: "Konfigurator" }] : []),
];

/*
 * Fixed header on every page: transparent and blurred, with faint rainbow colours slowly shimmering through
 * (globals.css → .header-shimmer). On phones the links fold into a hamburger menu.
 */
export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // on the home page, "/#section" links scroll there every time (also when that hash is already in the address)
  const toSection = (href: string) => (e: React.MouseEvent) => {
    if (pathname !== "/" || !href.startsWith("/#")) return;
    const el = document.getElementById(href.slice(2));
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, "", href);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // close the menu when the page changes (adjusted during render, no effect needed), and with Escape
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="header-shimmer relative border-b border-white/25 bg-white/35 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
        <div className="relative mx-auto flex h-[var(--header-h)] max-w-6xl items-center justify-between gap-4 px-4 sm:px-5">
          <Link href="/" aria-label="NOSO Startseite" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain SVG logo */}
            <img src="/brand/noso-logo-black.svg" alt="NOSO Cycling" width={96} height={28} className="h-6 w-auto sm:h-7" />
          </Link>

          {/* desktop */}
          <nav aria-label="Hauptnavigation" className="hidden items-center gap-6 text-sm font-semibold uppercase tracking-wide md:flex">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={toSection(l.href)} className="text-black/75 transition hover:text-black">
                {l.label}
              </Link>
            ))}
            <Link href="/#join" onClick={toSection("/#join")} className="text-black/75 transition hover:text-black">Join</Link>
            <Link href="/login" className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-black transition hover:opacity-80">Login</Link>
          </nav>

          {/* mobile */}
          <div className="flex items-center gap-1 md:hidden">
            <Link href="/#join" onClick={toSection("/#join")} className="px-3 py-1.5 text-sm font-semibold uppercase tracking-wide text-black/75">Join</Link>
            <Link href="/login" className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold uppercase tracking-wide text-black">Login</Link>
            <button
              type="button"
              aria-label={open ? "Menü schliessen" : "Menü öffnen"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
              className="grid h-11 w-11 place-items-center rounded-full"
            >
              <span className="relative block h-3.5 w-6">
                <span className={`absolute left-0 h-0.5 w-6 bg-black transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                <span className={`absolute left-0 top-1.5 h-0.5 w-6 bg-black transition-opacity duration-200 ${open ? "opacity-0" : ""}`} />
                <span className={`absolute left-0 h-0.5 w-6 bg-black transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* mobile menu */}
      <nav
        id="mobile-menu"
        aria-label="Hauptnavigation mobil"
        inert={!open}
        className={`header-shimmer fixed inset-x-0 bottom-0 top-[calc(var(--header-h)+env(safe-area-inset-top))] bg-white/80 backdrop-blur-2xl transition-opacity duration-300 md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <ul className="relative flex flex-col gap-1 px-6 pt-8 text-4xl font-black uppercase tracking-tighter">
          {[...navLinks, { href: "/#join", label: "Join" }, { href: "/login", label: "Login" }].map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={(e) => { setOpen(false); toSection(l.href)(e); }} className="block py-2 text-black active:text-[var(--accent)]">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-foreground/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-foreground/50 sm:flex-row sm:justify-between">
        <p className="font-black uppercase tracking-tighter text-foreground">NOSO Cycling</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-[var(--accent)]">
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            Instagram
          </a>
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-foreground">{l.label}</Link>
          ))}
          <Link href="/rides" className="hover:text-foreground">Rides</Link>
          <Link href="/faq" className="hover:text-foreground">FAQ</Link>
        </div>
      </div>
    </footer>
  );
}
