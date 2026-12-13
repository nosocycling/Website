import Link from "next/link";
import { HOME_KITS, PRODUCTION_FACTS } from "@/data/home-kits";

/*
 * Section 3 on the homepage: three kits with prices, how production works, and the lookbook cover as the way in.
 * No JavaScript: on phones the kits are a row you swipe through (scroll snap), on wide screens three columns.
 */

const chf = (n: number) => `CHF ${n.toLocaleString("de-CH")}`;

export function LookbookTeaser() {
  return (
    <section id="lookbook" aria-labelledby="lookbook-title" className="py-20">
      <div className="mx-auto max-w-6xl px-5">
        <p className="font-salted rotate-2 text-xl text-[var(--accent)]">swipe mal →</p>
        <h2 id="lookbook-title" className="mt-2 text-[clamp(2.5rem,11vw,5rem)] font-black uppercase leading-[0.9] tracking-tighter">
          Lookbook
        </h2>
        <p className="mt-3 max-w-md text-foreground/60">Drei Kits aus dem aktuellen Drop. Alle Teile, alle Farben im Lookbook.</p>
      </div>

      {/* kits: a swipeable row on phones, a grid from md up */}
      <ul className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:gap-5 md:overflow-visible [&::-webkit-scrollbar]:hidden">
        {HOME_KITS.map((k) => (
          <li key={k.name} className="w-[78%] shrink-0 snap-center sm:w-[46%] md:w-auto">
            <Link href="/lookbook" className="group block">
              <div className="relative overflow-hidden rounded-2xl bg-neutral-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- same pre-sized files as the hero strip (already cached) */}
                <img
                  src={`/hero-strip/${k.photo}-840.webp`}
                  srcSet={`/hero-strip/${k.photo}-480.webp 480w, /hero-strip/${k.photo}-840.webp 840w`}
                  sizes="(min-width: 768px) 33vw, 78vw"
                  alt={k.alt}
                  width={840}
                  height={1120}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[3/4] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
                <span
                  className="absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-black"
                  style={{ background: k.tint }}
                >
                  {k.price === null ? "Preis folgt" : chf(k.price)}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className="text-2xl font-black uppercase tracking-tighter">{k.name}</h3>
                <span className="text-sm font-bold uppercase tracking-wide text-foreground/50 transition group-hover:text-foreground">Ansehen →</span>
              </div>
              <p className="mt-1 text-sm text-foreground/55">{k.pieces.join(" · ")}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mx-auto max-w-6xl px-5">
        <Link
          href="/lookbook"
          className="mt-4 inline-block rounded-full border-2 border-foreground px-7 py-3 font-bold uppercase tracking-wide transition hover:bg-foreground hover:text-background"
        >
          Mehr Kits im Lookbook
        </Link>

        {/* how it works */}
        <dl className="mt-16 grid gap-8 border-t border-foreground/10 pt-10 sm:grid-cols-3">
          {PRODUCTION_FACTS.map((f) => (
            <div key={f.label}>
              <dt className="flex items-baseline gap-2">
                <span className="text-5xl font-black tracking-tighter">{f.big}</span>
                <span className="text-sm font-bold uppercase tracking-widest text-foreground/50">{f.label}</span>
              </dt>
              <dd className="mt-2 text-foreground/70">{f.text}</dd>
            </div>
          ))}
        </dl>

        {/* the lookbook cover as the door into the full lookbook */}
        <Link
          href="/lookbook"
          className="group mt-16 grid items-center gap-6 overflow-hidden rounded-3xl bg-neutral-900 p-5 text-white sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:p-8"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
          <img
            src="/lookbook-teaser/cover-900.webp"
            srcSet="/lookbook-teaser/cover-480.webp 480w, /lookbook-teaser/cover-900.webp 900w"
            sizes="(min-width: 640px) 40vw, 90vw"
            alt="Cover des NOSO Kit-Katalogs Drop 01: Fahrer im orangen Bib von hinten, Titel Not for sale. For riders."
            width={900}
            height={1350}
            loading="lazy"
            decoding="async"
            className="mx-auto w-full max-w-xs -rotate-2 rounded-lg shadow-2xl transition duration-500 group-hover:rotate-0 group-hover:scale-[1.02]"
          />
          <div>
            <p className="font-salted -rotate-2 text-xl text-[var(--accent)]">blätter mal rein</p>
            <h3 className="mt-2 text-4xl font-black uppercase leading-[0.95] tracking-tighter sm:text-5xl">Kit Katalog · Drop 01</h3>
            <p className="mt-3 max-w-sm text-white/70">Alle Kits, alle Teile, alle Details. Bestellen kannst du als Member, wenn ein Bestellfenster offen ist.</p>
            <span className="mt-6 inline-block rounded-full bg-[var(--accent)] px-7 py-3 font-bold uppercase tracking-wide text-black">
              Zum Lookbook
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
