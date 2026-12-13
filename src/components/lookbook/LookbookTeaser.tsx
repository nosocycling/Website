import Link from "next/link";
import { HOME_KITS, PIECES, PRODUCTION_FACTS, priceOf } from "@/data/home-kits";

/*
 * Section 3 on the homepage: three kits, the prices (a big selling point, so loud and clear) and how
 * production works. No JavaScript: on phones the kits are a row you swipe through (scroll snap),
 * on wide screens three columns.
 */

const BASE = priceOf("jersey") + priceOf("bib"); // jersey + bib, the kit most people start with
const FULL = PIECES.reduce((sum, p) => sum + p.price, 0);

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
                  className="absolute left-3 top-3 rounded-full px-3 py-1.5 text-sm font-black uppercase tracking-tight text-black shadow-sm"
                  style={{ background: k.tint }}
                >
                  ab CHF {BASE}.–
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <h3 className="text-2xl font-black uppercase tracking-tighter">{k.name}</h3>
                <span className="text-sm font-bold uppercase tracking-wide text-foreground/50 transition group-hover:text-foreground">Ansehen →</span>
              </div>
              <p className="mt-1 text-sm text-foreground/55">
                {k.pieces.map((id) => PIECES.find((p) => p.id === id)!.label).join(" · ")}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mx-auto max-w-6xl px-5">
        {/* prices: the same for every kit */}
        <div className="relative mt-10 rounded-3xl bg-neutral-950 p-6 text-white sm:p-10">
          <p className="font-salted absolute -top-4 right-5 rotate-3 rounded-full bg-[var(--accent)] px-3 py-1 text-lg text-black sm:right-10">
            kein witz!
          </p>
          <h3 className="text-[clamp(2rem,9vw,3.5rem)] font-black uppercase leading-[0.9] tracking-tighter">
            Faire Preise.
            <br />
            <span className="text-white/45">Für jedes Kit.</span>
          </h3>
          <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-4">
            {PIECES.map((p) => (
              <li key={p.id} className="bg-neutral-950 p-4 sm:p-5">
                <span className="block text-sm font-bold uppercase tracking-widest text-white/55">{p.label}</span>
                <span className="mt-1 block text-4xl font-black tracking-tighter sm:text-5xl">
                  {p.price}
                  <span className="ml-1 text-base font-bold tracking-normal text-white/55">CHF</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-white/70">
            Trikot + Bib: <strong className="text-white">CHF {BASE}.–</strong> · Alle vier Teile: <strong className="text-white">CHF {FULL}.–</strong>
          </p>
        </div>

        <Link
          href="/lookbook"
          className="mt-8 inline-block rounded-full border-2 border-foreground px-7 py-3 font-bold uppercase tracking-wide transition hover:bg-foreground hover:text-background"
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
      </div>
    </section>
  );
}
