import type { Metadata } from "next";
import Link from "next/link";
import { LOOKBOOK, type LookbookKit } from "@/data/lookbook";
import { PIECES } from "@/data/home-kits";
import { KitNav } from "@/components/lookbook/KitNav";

export const metadata: Metadata = {
  title: "Lookbook",
  description: "Alle NOSO Kits: Trikot, Weste, Jacke und Bib in jedem Design. Faire Preise, nur auf Bestellung produziert.",
};

/*
 * The lookbook: every kit on one page, built for phones. A sticky row of kit names to jump around,
 * per kit a swipeable row of photos and the overview of all pieces. Only the kit row uses JavaScript.
 */

const label = (id: string) => PIECES.find((p) => p.id === id)!;

function Gallery({ kit, first }: { kit: LookbookKit; first: boolean }) {
  const slides = [
    ...kit.photos.map((alt, i) => ({ base: `/lookbook/${kit.slug}/photo-${i + 1}`, alt })),
    ...(kit.render ? [{ base: `/lookbook/${kit.slug}/render`, alt: `${kit.name} Rendering` }] : []),
  ];
  if (!slides.length) return null;
  return (
    <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:px-0 [&::-webkit-scrollbar]:hidden">
      {slides.map((s, i) => (
        <li key={s.base} className="w-[72%] shrink-0 snap-center sm:w-[44%] md:w-[calc(33.333%-0.35rem)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
          <img
            src={`${s.base}-840.webp`}
            srcSet={`${s.base}-480.webp 480w, ${s.base}-840.webp 840w`}
            sizes="(min-width: 768px) 30vw, 72vw"
            alt={s.alt}
            width={840}
            height={1120}
            loading={first && i === 0 ? "eager" : "lazy"}
            decoding="async"
            className="aspect-[3/4] w-full rounded-2xl bg-neutral-200 object-cover"
          />
        </li>
      ))}
    </ul>
  );
}

export default function LookbookPage() {
  return (
    <div className="pb-10">
      {/* intro */}
      {/* computer: back button fixed at the far left, always visible while scrolling */}
      <Link
        href="/"
        className="fixed left-5 top-[calc(var(--header-h)+env(safe-area-inset-top)+0.6rem)] z-50 hidden items-center gap-1.5 rounded-full border border-foreground/15 bg-white/85 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide shadow-sm backdrop-blur-xl hover:border-foreground md:inline-flex"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M11 18l-6-6 6-6" />
        </svg>
        Zrugg
      </Link>

      <section className="mx-auto max-w-5xl px-5 pt-4 sm:pt-8 md:pt-16">
        {/* phone: back link above the intro (the kit row below carries an arrow once you scroll) */}
        <Link
          href="/"
          className="-ml-2 inline-flex md:hidden items-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold uppercase tracking-wide text-foreground/70 hover:text-foreground"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Zrugg
        </Link>
        <div className="mt-4 sm:mt-6 md:hidden" />
        <p className="font-salted -rotate-2 text-xl text-[var(--accent)]">alli kits</p>
        <h1 className="mt-1 text-[clamp(3rem,15vw,7rem)] font-black uppercase leading-[0.85] tracking-tighter">Lookbook</h1>
        <p className="mt-4 max-w-md text-lg text-foreground/70">
          {LOOKBOOK.length} Kits. Trikot, Weste, Jacke und Bib gibt es in jedem Design, immer zum gleichen Preis.
        </p>

        <ul className="mt-6 flex flex-wrap gap-2">
          {PIECES.map((p) => (
            <li key={p.id} className="rounded-full bg-neutral-950 px-4 py-2 text-sm font-bold uppercase tracking-wide text-white">
              {p.label} <span className="text-[var(--accent)]">{p.price}.–</span>
            </li>
          ))}
        </ul>

        <p className="mt-6 max-w-lg text-sm text-foreground/60">
          Produziert wird nur, was bestellt wurde: drei Bestellfenster pro Saison, rund drei Wochen nach Schluss ist dein Kit
          da. Bestellen kannst du als Teil der Community.{" "}
          <Link href="/#join" className="font-semibold text-foreground underline underline-offset-4">So wirst du Teil davon</Link>
        </p>
      </section>

      {/* jump to a kit */}
      <KitNav kits={LOOKBOOK.map(({ slug, name }) => ({ slug, name }))} />

      {/* the kits */}
      <div className="mx-auto max-w-5xl">
        {LOOKBOOK.map((k, i) => (
          <article key={k.slug} id={k.slug} aria-labelledby={`${k.slug}-title`} className="scroll-mt-16 border-b border-foreground/10 py-12 last:border-b-0">
            <header className="flex items-baseline gap-3 px-5 md:px-0">
              <span className="font-mono text-sm text-foreground/40">{String(i + 1).padStart(2, "0")}</span>
              <h2 id={`${k.slug}-title`} className="text-[clamp(2.25rem,10vw,4rem)] font-black uppercase leading-[0.9] tracking-tighter">
                {k.name}
              </h2>
            </header>
            {k.tagline && <p className="mt-2 px-5 text-foreground/60 md:px-0">{k.tagline}</p>}

            <div className="mt-5">
              <Gallery kit={k} first={i === 0} />
            </div>

            {/* all pieces at a glance */}
            <figure className="mx-5 mt-3 overflow-hidden rounded-2xl bg-neutral-100 md:mx-0">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
              <img
                src={`/lookbook/${k.slug}/flat-1200.webp`}
                srcSet={`/lookbook/${k.slug}/flat-720.webp 720w, /lookbook/${k.slug}/flat-1200.webp 1200w`}
                sizes="(min-width: 1024px) 64rem, 100vw"
                alt={`${k.name}: Jacke, Weste, Trikot und Bib im Überblick`}
                width={1200}
                height={685}
                loading="lazy"
                decoding="async"
                className="w-full"
              />
            </figure>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 px-5 md:px-0">
              <p className="text-sm text-foreground/60">
                {k.pieces.map((id) => `${label(id).label} ${label(id).price}.–`).join(" · ")}
              </p>
              <Link
                href="/members/kit-builder"
                className="ml-auto rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-black hover:opacity-80"
              >
                Kit zusammenstellen
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
