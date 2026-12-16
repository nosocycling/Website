import type { Metadata } from "next";
import Link from "next/link";
import { PIECES, type Piece } from "@/data/home-kits";
import { BackHomeLink } from "@/components/ScrollToHash";
import { ImagePlaceholder, PlaceholderBadge } from "@/components/Placeholder";

export const metadata: Metadata = {
  title: "Details",
  description: "Wie NOSO funktioniert: Bestellfenster, Produktion auf Bestellung, Preise, die Stoffe pro Teil und wieso es NOSO gibt.",
};

/*
 * Everything in detail, linked from the "Details" button under the second statement on the home page:
 * how ordering works, why Tim and Mick started NOSO, and the fabrics and details of every piece.
 * PLATZHALTER: founders text, detail shots (zipper, fabric, pad…) still to come.
 */

const STEPS = [
  {
    title: "Teil vo de Community wärde",
    text: "Bestellen können nur Mitglieder: nach einem Group Ride oder auf Einladung von jemandem, der schon dabei ist.",
  },
  {
    title: "Bestellfenster",
    text: "Drei Bestellfenster pro Saison. Nur wenn eines offen ist, kannst du bestellen: Kit und Teile wählen, Grösse angeben, fertig.",
  },
  {
    title: "Produktion",
    text: "Produziert wird nur, was bestellt wurde. Keine Lagerware, keine Rabattschlacht, darum die fairen Preise.",
  },
  {
    title: "Lieferung",
    text: "Rund drei Wochen nach Schluss des Bestellfensters ist dein Kit da.",
  },
];

// from the NOSO slides "Our Materials" (first drop); detail photos still to come (PLATZHALTER)
const FABRICS: Record<Piece, { fabric: string[]; details: string[] }> = {
  jersey: {
    fabric: [
      "Italienischer Stoff",
      "YKK-Zipper",
      "Nahtlose Ärmel",
      "3 Rückentaschen und 1 Zippertasche",
      "Aero-Schnitt",
      "Trikots mit Sonnen-Emblem: komplett perforiert, für heisse Sommertage",
    ],
    details: ["Zipper", "Ärmel", "Rückentaschen"],
  },
  gilet: {
    fabric: [
      "Leichter, atmungsaktiver und wasserdichter 3-Lagen-Stoff aus Italien",
      "Leichter, atmungsaktiver Mesh-Rücken",
      "2-Wege-YKK-Zipper",
      "Durchgehende Zipper-Abdeckung",
      "3 Rückentaschen",
    ],
    details: ["Mesh-Rücken", "2-Wege-Zipper", "Rückentaschen"],
  },
  jacket: {
    fabric: [
      "Strapazierfähiger, wasserdichter, wärmender Stoff aus Italien",
      "YKK-Vislon-Zipper",
      "Durchgehende Zipper-Abdeckung",
      "3 Rückentaschen und 1 Zippertasche",
      "Rutschfestes Power-Band",
    ],
    details: ["Zipper", "Stoff", "Power-Band"],
  },
  bib: {
    fabric: [
      "Italienischer Stoff mit Anti-Rutsch",
      "Roh geschnittener Beinabschluss mit Silikon innen",
      "Atmungsaktive Mesh-Träger",
      "High-Performance-Polster für lange Ausfahrten",
    ],
    details: ["Polster", "Mesh-Träger", "Beinabschluss"],
  },
};

export default function DetailsPage() {
  return (
    <div className="pb-20">
      {/* intro */}
      <section className="mx-auto max-w-5xl px-5 pt-4 sm:pt-8 md:pt-16">
        <BackHomeLink className="-ml-2 inline-flex items-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold uppercase tracking-wide text-foreground/70 hover:text-foreground">
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Zrugg
        </BackHomeLink>
        <p className="font-salted mt-4 -rotate-2 text-xl text-[var(--accent)] sm:mt-6">so gahts</p>
        <h1 className="mt-1 text-[clamp(3rem,15vw,7rem)] font-black uppercase leading-[0.85] tracking-tighter">Details</h1>
        <p className="mt-4 max-w-md text-lg text-foreground/70">
          Wie NOSO funktioniert, wieso es uns gibt und was in jedem Teil steckt.
        </p>
      </section>

      {/* 1 · how ordering works */}
      <section aria-labelledby="ablauf" className="mx-auto mt-20 max-w-5xl px-5">
        <h2 id="ablauf" className="text-[clamp(2.2rem,9vw,4.5rem)] font-black uppercase leading-[0.9] tracking-tighter">
          So funktionierts
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-neutral-100 p-5">
              <span className="font-salted text-3xl text-[var(--accent)]">{i + 1}</span>
              <h3 className="mt-1 text-xl font-black uppercase tracking-tight">{s.title}</h3>
              <p className="mt-2 text-foreground/65">{s.text}</p>
            </li>
          ))}
        </ol>

        {/* prices */}
        <div className="mt-10 rounded-2xl bg-black p-5 text-white sm:p-8">
          <p className="font-salted -rotate-1 text-2xl text-[var(--accent)]">jedes Design, gliche Priis</p>
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {PIECES.map((p) => (
              <li key={p.id}>
                <span className="block text-sm font-bold uppercase tracking-wide text-white/60">{p.label}</span>
                <span className="block text-4xl font-black tracking-tighter">CHF {p.price}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-sm text-foreground/60">
          Mehr Fragen?{" "}
          <Link href="/faq" className="font-semibold text-foreground underline underline-offset-4">FAQ</Link>
        </p>
      </section>

      {/* 2 · why we started NOSO */}
      <section aria-labelledby="wieso" className="mx-auto mt-24 max-w-5xl px-5">
        <h2 id="wieso" className="text-[clamp(2.2rem,9vw,4.5rem)] font-black uppercase leading-[0.9] tracking-tighter">
          Wieso es NOSO git
        </h2>
        <div className="mt-8 grid items-start gap-6 md:grid-cols-2">
          {/* the photo with the hand-written lines on top (Salted, like on Instagram) */}
          <figure className="relative overflow-hidden rounded-2xl bg-neutral-800">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
            <img
              src="/about/founders-1170.webp"
              srcSet="/about/founders-640.webp 640w, /about/founders-1170.webp 1170w"
              sizes="(min-width: 768px) 480px, 100vw"
              alt="Mick mit einer Banane im Mund und Tim auf ihren Velos, schwarz-weiss"
              width={1170}
              height={1755}
              loading="lazy"
              decoding="async"
              className="w-full"
            />
            <figcaption aria-hidden className="font-salted pointer-events-none absolute inset-0 text-[#e8653f]">
              <span className="absolute left-[8%] top-[6%] -rotate-3 text-[clamp(1.6rem,7.5vw,2.6rem)] leading-[0.95]">
                darum hemmer
                <br />
                NOSO gründet
              </span>
              <span className="absolute left-[12%] top-[38%] text-[clamp(1.2rem,5vw,1.8rem)] text-white">Mick</span>
              <span className="absolute left-[68%] top-[50%] text-[clamp(1.2rem,5vw,1.8rem)] text-white">Tim</span>
              <span className="absolute bottom-[8%] right-[7%] -rotate-3 text-right text-[clamp(1.4rem,6.5vw,2.3rem)] leading-[0.95]">
                geili Designs
                <br />
                top Qualität
                <br />
                fairi Priise
              </span>
            </figcaption>
          </figure>
          <div>
            <PlaceholderBadge label="Text folgt" />
            <p className="mt-4 text-lg text-foreground/75">
              Tim und Mick fahren selber Velo, und sie hat genervt, dass Velokleider so teuer sind und alle gleich aussehen. Also
              haben sie ihre eigenen Kits gemacht: bunt, fair im Preis und nur für Leute, die mitfahren.
            </p>
            <p className="font-salted mt-6 -rotate-2 text-2xl text-[var(--accent)]">– Tim & Mick</p>
          </div>
        </div>
      </section>

      {/* 3 · fabrics and details per piece */}
      <section aria-labelledby="stoffe" className="mx-auto mt-24 max-w-5xl px-5">
        <h2 id="stoffe" className="text-[clamp(2.2rem,9vw,4.5rem)] font-black uppercase leading-[0.9] tracking-tighter">
          Stoff & Details
        </h2>
        <div className="mt-2">
          <PlaceholderBadge label="Detail-Fotos folgen" />
        </div>
        <div className="mt-10 space-y-16">
          {PIECES.map((p) => (
            <article key={p.id} aria-labelledby={`piece-${p.id}`}>
              <div className="flex items-baseline justify-between gap-3 border-b border-foreground/10 pb-3">
                <h3 id={`piece-${p.id}`} className="text-3xl font-black uppercase tracking-tighter">{p.label}</h3>
                <span className="font-salted text-2xl">CHF {p.price}</span>
              </div>
              <ul className="mt-4 max-w-xl space-y-1.5 text-foreground/75">
                {FABRICS[p.id].fabric.map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <span aria-hidden className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    {f}
                  </li>
                ))}
              </ul>
              {/* main photo plus detail shots: a swipeable row on phones */}
              <ul className="-mx-5 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
                <li className="w-[62%] shrink-0 snap-center md:w-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
                  <img src={p.image} alt={p.alt} loading="lazy" decoding="async" className="aspect-[3/4] w-full rounded-2xl bg-neutral-200 object-cover" />
                </li>
                {FABRICS[p.id].details.map((d) => (
                  <li key={d} className="w-[62%] shrink-0 snap-center md:w-auto">
                    <ImagePlaceholder color="#9aa3ad" label={d} className="aspect-[3/4] w-full rounded-2xl" />
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* on to the kits */}
      <section className="mx-auto mt-24 max-w-5xl px-5 text-center">
        <p className="font-salted -rotate-2 text-3xl">gnueg gläse?</p>
        <Link href="/lookbook" className="font-salted mt-5 inline-block rounded-full bg-[var(--accent)] px-8 py-3 text-3xl text-black">
          Zum Lookbook
        </Link>
      </section>
    </div>
  );
}
