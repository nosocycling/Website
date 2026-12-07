import type { Metadata } from "next";
import Link from "next/link";
import { designs } from "@/data/designs";

export const metadata: Metadata = { title: "Lookbook" };

export default function LookbookPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Lookbook</h1>
      <p className="mt-4 max-w-xl text-foreground/60">
        Alle NOSO-Designs. Bestellen kannst du als Mitglied, solange ein Bestellfenster offen ist.
      </p>
      <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {designs.map((d) => (
          <Link key={d.slug} href={`/lookbook/${d.slug}`} className="group flex flex-col gap-3">
            <div className="overflow-hidden rounded-xl bg-foreground/[0.04]">
              {/* eslint-disable-next-line @next/next/no-img-element -- local mockups, sizes vary */}
              <img
                src={d.image}
                alt={d.name}
                loading="lazy"
                className="aspect-[16/10] w-full object-contain transition duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <h2 className="text-lg font-black uppercase tracking-tight group-hover:text-[var(--accent)]">{d.name}</h2>
          </Link>
        ))}
      </div>
    </div>
  );
}
