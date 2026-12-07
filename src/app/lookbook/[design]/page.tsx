import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { designs } from "@/data/designs";

export function generateStaticParams() {
  return designs.map((d) => ({ design: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lookbook/[design]">): Promise<Metadata> {
  const { design } = await params;
  return { title: designs.find((d) => d.slug === design)?.name ?? "Lookbook" };
}

export default async function DesignPage({ params }: PageProps<"/lookbook/[design]">) {
  const { design: slug } = await params;
  const index = designs.findIndex((d) => d.slug === slug);
  if (index === -1) notFound();
  const design = designs[index];
  const prev = designs[(index - 1 + designs.length) % designs.length];
  const next = designs[(index + 1) % designs.length];

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Link href="/lookbook" className="text-sm font-bold uppercase tracking-widest text-foreground/50 hover:text-foreground">
        ← Lookbook
      </Link>
      <h1 className="mt-4 text-5xl font-black uppercase tracking-tighter sm:text-7xl">{design.name}</h1>
      {design.tagline && <p className="mt-3 text-foreground/60">{design.tagline}</p>}

      <div className="mt-10 flex flex-col gap-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- local mockups, sizes vary */}
        <img src={design.image} alt={`${design.name} Mockup`} className="w-full rounded-xl bg-foreground/[0.04]" />
        {design.render && (
          // eslint-disable-next-line @next/next/no-img-element -- local render
          <img src={design.render} alt={`${design.name} Rendering`} className="w-full rounded-xl bg-foreground/[0.04]" />
        )}
      </div>

      <div className="mt-12 flex items-center justify-between border-t border-foreground/10 pt-6 text-sm font-bold uppercase tracking-wide">
        <Link href={`/lookbook/${prev.slug}`} className="hover:text-[var(--accent)]">← {prev.name}</Link>
        <Link href="/members/kit-builder" className="rounded-full bg-[var(--accent)] px-5 py-2 text-black hover:opacity-80">
          Kit zusammenstellen
        </Link>
        <Link href={`/lookbook/${next.slug}`} className="hover:text-[var(--accent)]">{next.name} →</Link>
      </div>
    </div>
  );
}
