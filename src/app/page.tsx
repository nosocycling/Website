import Link from "next/link";
import { collections } from "@/data/collections";
import { ImagePlaceholder, PlaceholderBadge } from "@/components/Placeholder";
import { ColumnHero } from "@/components/hero/ColumnHero";

const steps = [
  { n: "01", title: "Mitfahren", text: "Komm an einen NOSO Group Ride. Danach bekommst du einen Zugangscode." },
  { n: "02", title: "Oder eingeladen werden", text: "Jemand aus der Community lädt dich mit deiner E-Mail-Adresse ein." },
  { n: "03", title: "Bestellen", text: "Wenn ein Bestellfenster offen ist, stellst du dein Kit zusammen und bestellst." },
];

export default function Home() {
  return (
    <>
      <ColumnHero />

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:pt-36">
        <PlaceholderBadge label="Platzhalter-Text" />
        <p className="mt-6 max-w-xl text-lg text-foreground/70">
          NOSO ist eine Community-Brand. Unser Kit kannst du nur bestellen, wenn du Teil der Community bist.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/lookbook" className="rounded-full bg-[var(--accent)] px-7 py-3 font-bold uppercase tracking-wide text-black hover:opacity-80">
            Lookbook ansehen
          </Link>
          <Link href="/rides" className="rounded-full border border-foreground/30 px-7 py-3 font-bold uppercase tracking-wide hover:border-foreground">
            Wie komme ich rein?
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Kollektionen</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {collections.map((c) => (
            <Link key={c.slug} href={`/lookbook/${c.slug}`} className="group block">
              <ImagePlaceholder color={c.accent} label={`${c.name} Key Visual`} className="aspect-[4/5] rounded-2xl transition group-hover:scale-[0.98]" />
              <div className="mt-4 flex items-baseline justify-between">
                <h3 className="text-3xl font-black uppercase tracking-tighter">{c.name}</h3>
                <span className="text-sm text-foreground/50">{c.season}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-foreground/10 bg-foreground/[0.03]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n}>
              <span className="font-mono text-[var(--accent)]">{s.n}</span>
              <h3 className="mt-2 text-2xl font-black uppercase tracking-tighter">{s.title}</h3>
              <p className="mt-2 text-foreground/60">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
