import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDateTime, getUpcomingRides } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Rides" };

export default function RidesPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Rides</h1>
      <p className="mt-6 max-w-2xl text-lg text-foreground/70">
        NOSO kann man nicht einfach kaufen. Komm an einen Group Ride: Danach bekommst du einen Zugangscode und bist
        Teil der Community. Oder lass dich von einem Mitglied einladen.
      </p>

      <section className="mt-14">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Nächste Group Rides</h2>
        {isSupabaseConfigured() ? (
          <Suspense fallback={<p className="mt-4 text-foreground/50">Lädt …</p>}>
            <RideList />
          </Suspense>
        ) : (
          <p className="mt-4 text-foreground/50">Die Ride-Daten erscheinen hier, sobald die Datenbank verbunden ist.</p>
        )}
      </section>

      <div className="mt-14 flex flex-wrap gap-4">
        <Link href="/join" className="rounded-full bg-[var(--accent)] px-7 py-3 font-bold uppercase tracking-wide text-black hover:opacity-80">
          Ich habe einen Code
        </Link>
        <Link href="/login" className="rounded-full border border-foreground/30 px-7 py-3 font-bold uppercase tracking-wide hover:border-foreground">
          Login
        </Link>
      </div>
    </div>
  );
}

async function RideList() {
  const rides = await getUpcomingRides();
  if (rides.length === 0) {
    return <p className="mt-4 text-foreground/60">Gerade sind keine Rides geplant. Folge uns auf Instagram, dort kündigen wir sie an.</p>;
  }
  return (
    <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
      {rides.map((r) => (
        <li key={r.id} className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:gap-6">
          <p className="w-56 shrink-0 font-mono text-sm uppercase text-[var(--accent)]">{formatDateTime(r.starts_at)}</p>
          <div className="flex flex-col gap-1">
            <p className="text-xl font-black uppercase tracking-tight">{r.title}</p>
            <p className="text-foreground/70">
              {r.meeting_point}
              {r.distance_km ? ` · ${r.distance_km} km` : ""}
              {r.pace ? ` · ${r.pace}` : ""}
            </p>
            {r.note && <p className="text-sm text-foreground/50">{r.note}</p>}
            {r.link && (
              <a href={r.link} target="_blank" rel="noreferrer" className="text-sm underline">
                Route ansehen
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
