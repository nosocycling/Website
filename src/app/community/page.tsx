import type { Metadata } from "next";
import Link from "next/link";
import { PlaceholderBadge } from "@/components/Placeholder";

export const metadata: Metadata = { title: "Community" };

export default function CommunityPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Community</h1>
      <p className="mt-6 text-lg text-foreground/70">
        NOSO kann man nicht einfach kaufen. Unser Kit gibt es nur für Leute, die Teil der Community sind. Es gibt zwei Wege rein.
      </p>

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-foreground/10 p-6">
          <span className="font-mono text-[var(--accent)]">Weg 01</span>
          <h2 className="mt-2 text-3xl font-black uppercase tracking-tighter">Fahr mit</h2>
          <p className="mt-3 text-foreground/60">
            Komm an einen Group Ride. Danach schicken wir dir einen Zugangscode, mit dem du dich registrierst.
          </p>
          <Link href="/join" className="mt-5 inline-block font-bold uppercase tracking-wide text-[var(--accent)] hover:underline">
            Code eingeben →
          </Link>
        </div>
        <div className="rounded-2xl border border-foreground/10 p-6">
          <span className="font-mono text-[var(--accent)]">Weg 02</span>
          <h2 className="mt-2 text-3xl font-black uppercase tracking-tighter">Werde eingeladen</h2>
          <p className="mt-3 text-foreground/60">
            Kennst du jemanden aus der Community? Mitglieder können dich mit deiner E-Mail-Adresse einladen.
          </p>
          <Link href="/login" className="mt-5 inline-block font-bold uppercase tracking-wide text-[var(--accent)] hover:underline">
            Schon Mitglied? Login →
          </Link>
        </div>
      </div>

      <section className="mt-16">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Nächste Group Rides</h2>
          <PlaceholderBadge />
        </div>
        {/* PLATZHALTER: echte Rides eintragen oder auf Instagram/Strava verlinken */}
        <ul className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10">
          {["Platzhalter-Datum · Treffpunkt · Distanz", "Platzhalter-Datum · Treffpunkt · Distanz"].map((r, i) => (
            <li key={i} className="py-4 text-foreground/70">{r}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
