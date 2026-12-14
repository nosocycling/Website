import Link from "next/link";
import { HOME_KITS, PIECES, PRODUCTION_FACTS } from "@/data/home-kits";
import { LOOKBOOK } from "@/data/lookbook";

/*
 * Section 3 on the homepage: three kits, the prices (a big selling point, so loud and clear) and how
 * production works. No JavaScript: on phones the kits are a row you swipe through (scroll snap),
 * on wide screens three columns.
 */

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
            <Link href={`/lookbook#${k.photo}`} className="group block">
              <div className="relative overflow-hidden rounded-2xl bg-neutral-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP */}
                <img
                  src={`/kits-teaser/${k.photo}-840.webp`}
                  srcSet={`/kits-teaser/${k.photo}-480.webp 480w, /kits-teaser/${k.photo}-840.webp 840w`}
                  sizes="(min-width: 768px) 33vw, 78vw"
                  alt={k.alt}
                  width={840}
                  height={1120}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[3/4] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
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

        {/* phones: the end of the swipe row leads to all kits */}
        <li className="w-[78%] shrink-0 snap-center sm:w-[46%] md:hidden">
          <Link
            href="/lookbook"
            className="flex aspect-[3/4] flex-col justify-between rounded-2xl bg-[var(--accent)] p-5 text-black"
          >
            <span className="font-salted -rotate-3 text-2xl">no meh?</span>
            <span>
              <span className="block text-6xl font-black leading-none tracking-tighter">+{LOOKBOOK.length - HOME_KITS.length}</span>
              <span className="mt-2 block text-2xl font-black uppercase leading-none tracking-tighter">Alli Kits →</span>
            </span>
          </Link>
        </li>
      </ul>

      <div className="mx-auto max-w-6xl px-5">
        <Link
          href="/lookbook"
          className="cta-glow mt-6 flex w-full items-center justify-between gap-4 rounded-full bg-[var(--accent)] py-4 pl-7 pr-4 text-black transition active:scale-[0.98] md:mx-auto md:w-auto md:max-w-md"
        >
          <span>
            <span className="block text-2xl font-black uppercase leading-none tracking-tighter sm:text-3xl">Alli Kits</span>
            <span className="mt-1 block text-xs font-bold uppercase tracking-widest text-black/60">{LOOKBOOK.length} Designs im Lookbook</span>
          </span>
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black text-2xl text-white">
            <span className="cta-arrow">→</span>
          </span>
        </Link>

        {/* prices: the same for every kit, a big selling point */}
        <div className="mt-12 rounded-3xl bg-neutral-950 p-6 text-white sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-[clamp(2.25rem,11vw,4rem)] font-black uppercase leading-[0.9] tracking-tighter">
              Weniger zahle,
              <br />
              besser usgseh.
            </h3>
            <p className="font-salted mt-1 shrink-0 rotate-6 text-xl text-[var(--accent)] sm:text-2xl">kein witz!</p>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/15 sm:grid-cols-4">
            {PIECES.map((p) => (
              <li key={p.id} className="bg-neutral-950 p-3 sm:p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- small pre-cropped WebP */}
                <img
                  src={p.image}
                  alt={p.alt}
                  width={480}
                  height={480}
                  loading="lazy"
                  decoding="async"
                  className="mb-3 aspect-square w-full rounded-xl bg-neutral-800 object-cover"
                />
                <span className="block text-sm font-bold uppercase tracking-widest text-white/55">{p.label}</span>
                <span className="mt-1 block text-4xl font-black tracking-tighter sm:text-5xl">
                  {p.price}
                  <span className="ml-1 text-base font-bold tracking-normal text-white/55">CHF</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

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
