import Link from "next/link";

export const navLinks = [
  { href: "/lookbook", label: "Lookbook" },
  { href: "/kit-builder", label: "Kit Builder" },
  { href: "/community", label: "Community" },
  { href: "/faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="text-2xl font-black uppercase tracking-tighter">
          NOSO
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1 text-sm font-semibold uppercase tracking-wide">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-white/70 transition hover:text-[var(--accent)]">
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="text-white/70 transition hover:text-white">Login</Link>
          <Link href="/join" className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-black transition hover:opacity-80">Join</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-white/50 sm:flex-row sm:justify-between">
        <p className="font-black uppercase tracking-tighter text-white">NOSO Cycling</p>
        <div className="flex gap-5">
          {/* PLATZHALTER: echten Instagram-Link eintragen */}
          <a href="https://instagram.com/" className="hover:text-white">Instagram (Platzhalter)</a>
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-white">{l.label}</Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
