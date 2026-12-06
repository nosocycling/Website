import type { Metadata } from "next";
import Link from "next/link";
import { collections } from "@/data/collections";
import { ImagePlaceholder } from "@/components/Placeholder";

export const metadata: Metadata = { title: "Lookbook" };

export default function LookbookPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Lookbook</h1>
      <p className="mt-4 max-w-xl text-foreground/60">
        Alle Kollektionen zum Durchklicken. Bestellen kannst du als Community-Mitglied, solange ein Bestellfenster offen ist.
      </p>
      <div className="mt-12 space-y-16">
        {collections.map((c) => (
          <Link key={c.slug} href={`/lookbook/${c.slug}`} className="group grid gap-6 sm:grid-cols-[2fr_1fr]">
            <ImagePlaceholder color={c.accent} label={`${c.name} Key Visual`} className="aspect-[16/9] rounded-2xl" />
            <div className="flex flex-col justify-end">
              <span className="text-sm uppercase tracking-widest text-foreground/50">{c.season}</span>
              <h2 className="text-5xl font-black uppercase tracking-tighter group-hover:text-[var(--accent)]">{c.name}</h2>
              <p className="mt-2 text-foreground/60">{c.tagline}</p>
              <span className="mt-4 text-sm font-bold uppercase tracking-wide">{c.products.length} Teile ansehen →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
