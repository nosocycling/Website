import type { Metadata } from "next";
import { PlaceholderBadge } from "@/components/Placeholder";

export const metadata: Metadata = { title: "FAQ" };

// PLATZHALTER: Antworten mit dem Team abstimmen (Preise, Lieferzeit, Grössen, Rückgabe)
const faqs = [
  {
    q: "Warum kann ich nicht einfach bestellen?",
    a: "NOSO ist eine Community-Brand. Bestellen können nur Mitglieder: entweder nach einem Group Ride mit Zugangscode, oder auf Einladung eines Mitglieds.",
  },
  {
    q: "Was ist ein Bestellfenster?",
    a: "Wir produzieren in Runden. Zwei- bis dreimal pro Jahr ist ein Bestellfenster offen. Nur dann kannst du bestellen. (Platzhalter: genaue Daten)",
  },
  { q: "Wie lange dauert die Lieferung?", a: "Platzhalter: Lieferzeit nach Schluss des Bestellfensters." },
  { q: "Welche Grösse passt mir?", a: "Platzhalter: Link zur Grössentabelle." },
  { q: "Wie bezahle ich?", a: "Platzhalter: Zahlungsart (z.B. Rechnung oder TWINT nach Bestellschluss)." },
  { q: "Kann ich jemanden einladen?", a: "Ja. Als Mitglied kannst du im Mitgliederbereich Freunde per E-Mail einladen." },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16">
      <div className="flex items-center gap-4">
        <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">FAQ</h1>
        <PlaceholderBadge label="Texte prüfen" />
      </div>
      <div className="mt-12 divide-y divide-foreground/10 border-y border-foreground/10">
        {faqs.map((f) => (
          <details key={f.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold">
              {f.q}
              <span className="text-[var(--accent)] transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-foreground/60">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
