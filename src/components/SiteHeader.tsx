import Link from "next/link";

export const navLinks = [
  { href: "/lookbook", label: "Lookbook" },
  { href: "/kit-builder", label: "Kit Builder" },
  { href: "/community", label: "Community" },
  { href: "/faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-foreground/10 bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" aria-label="NOSO Startseite">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain SVG logo */}
          <img src="/brand/noso-logo-black.svg" alt="NOSO" className="h-7 w-auto" />
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 text-sm font-semibold uppercase tracking-wide">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-foreground/70 transition hover:text-[var(--accent)]">
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="text-foreground/70 transition hover:text-foreground">Login</Link>
          <Link href="/join" className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-black transition hover:opacity-80">Join</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-foreground/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-foreground/50 sm:flex-row sm:justify-between">
        <p className="font-black uppercase tracking-tighter text-foreground">NOSO Cycling</p>
        <div className="flex gap-5">
          {/* PLATZHALTER: echten Instagram-Link eintragen */}
          <a href="https://instagram.com/" className="hover:text-foreground">Instagram (Platzhalter)</a>
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-foreground">{l.label}</Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
