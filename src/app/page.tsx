import Link from "next/link";
import { Suspense } from "react";
import { designs } from "@/data/designs";
import { faqs } from "@/data/faq";
import { formatDateTime, getUpcomingRides } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// One-Pager: kurze Übersicht mit Lookbook, Rides und FAQ. Details auf den Unterseiten.

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-20 sm:pt-28">
        <h1 className="text-5xl font-black uppercase leading-[0.9] tracking-tighter sm:text-8xl">
          Not for sale.
          <br />
          <span className="text-[var(--accent)]">For riders.</span>
        </h1>
        <p className="mt-6 max-w-lg text-lg text-foreground/60">
          NOSO ist eine Community. Unser Kit gibt es nur für Leute, die mitfahren.
        </p>
      </section>

      <Section id="lookbook" title="Lookbook" href="/lookbook" linkLabel={`Alle ${designs.length} Designs`}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {designs.slice(0, 6).map((d) => (
            <Link key={d.slug} href={`/lookbook/${d.slug}`} className="group flex flex-col gap-2">
              <div className="overflow-hidden rounded-xl bg-foreground/[0.04]">
                {/* eslint-disable-next-line @next/next/no-img-element -- local mockups */}
                <img
                  src={d.image}
                  alt={d.name}
                  loading="lazy"
                  className="aspect-[16/10] w-full object-contain transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <span className="text-sm font-bold uppercase tracking-tight group-hover:text-[var(--accent)]">{d.name}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section id="rides" title="Rides" href="/rides" linkLabel="Alle Rides">
        <p className="mb-4 max-w-lg text-foreground/60">
          Fahr mit, und du bekommst einen Zugangscode für die Community.
        </p>
        {isSupabaseConfigured() ? (
          <Suspense fallback={<p className="text-foreground/50">Lädt …</p>}>
            <NextRides />
          </Suspense>
        ) : (
          <p className="text-foreground/50">Die nächsten Rides erscheinen hier.</p>
        )}
      </Section>

      <Section id="faq" title="FAQ" href="/faq" linkLabel="Alle Fragen">
        <div className="divide-y divide-foreground/10 border-y border-foreground/10">
          {faqs.slice(0, 3).map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none font-bold uppercase tracking-tight">
                <span className="mr-2 text-[var(--accent)] group-open:hidden">+</span>
                <span className="mr-2 hidden text-[var(--accent)] group-open:inline">–</span>
                {f.q}
              </summary>
              <p className="mt-2 max-w-2xl text-foreground/60">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
    </>
  );
}

function Section({
  id,
  title,
  href,
  linkLabel,
  children,
}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-20 border-t border-foreground/10 px-5 py-14">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-3xl font-black uppercase tracking-tighter sm:text-4xl">{title}</h2>
        <Link href={href} className="text-sm font-bold uppercase tracking-wide text-foreground/60 hover:text-[var(--accent)]">
          {linkLabel} →
        </Link>
      </div>
      {children}
    </section>
  );
}

async function NextRides() {
  const rides = (await getUpcomingRides()).slice(0, 3);
  if (rides.length === 0) {
    return <p className="text-foreground/60">Gerade sind keine Rides geplant. Wir kündigen sie auf Instagram an.</p>;
  }
  return (
    <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
      {rides.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-6">
          <span className="w-56 shrink-0 font-mono text-sm uppercase text-[var(--accent)]">{formatDateTime(r.starts_at)}</span>
          <span className="font-bold uppercase">{r.title}</span>
          <span className="text-foreground/60">{r.meeting_point}</span>
        </li>
      ))}
    </ul>
  );
}
