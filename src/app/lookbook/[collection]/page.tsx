import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabels, collections, getCollection } from "@/data/collections";
import { ImagePlaceholder, PlaceholderBadge } from "@/components/Placeholder";

export function generateStaticParams() {
  return collections.map((c) => ({ collection: c.slug }));
}

export async function generateMetadata(props: PageProps<"/lookbook/[collection]">): Promise<Metadata> {
  const { collection } = await props.params;
  return { title: getCollection(collection)?.name ?? "Lookbook" };
}

export default async function CollectionPage(props: PageProps<"/lookbook/[collection]">) {
  const { collection: slug } = await props.params;
  const c = getCollection(slug);
  if (!c) notFound();

  return (
    <div style={{ ["--accent" as string]: c.accent }}>
      <section className="mx-auto max-w-6xl px-5 py-16">
        <Link href="/lookbook" className="text-sm uppercase tracking-widest text-foreground/50 hover:text-foreground">← Alle Kollektionen</Link>
        <h1 className="mt-4 text-7xl font-black uppercase tracking-tighter text-[var(--accent)] sm:text-9xl">{c.name}</h1>
        <p className="mt-2 text-foreground/50">{c.season}</p>
        <p className="mt-6 max-w-2xl text-lg text-foreground/70">{c.story}</p>
      </section>

      <section className="mx-auto max-w-6xl px-5">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Shooting</h2>
          <PlaceholderBadge />
        </div>
        <div className="mt-6 flex snap-x gap-4 overflow-x-auto pb-4">
          {c.shootPhotos.map((p, i) => (
            <ImagePlaceholder key={i} color={c.accent} label={p.caption} className="aspect-[3/4] w-72 shrink-0 snap-start rounded-2xl sm:w-96" />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">Die Teile</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {c.products.map((p) => (
            <article key={p.id} className="rounded-2xl border border-foreground/10 p-3">
              <ImagePlaceholder color={p.color} label={`Rendering ${categoryLabels[p.category]}`} className="aspect-square rounded-xl" />
              <div className="px-1 pt-4 pb-1">
                <span className="text-xs uppercase tracking-widest text-foreground/50">{categoryLabels[p.category]}</span>
                <h3 className="text-xl font-black uppercase tracking-tight">{p.name}</h3>
                <p className="mt-1 text-sm text-foreground/60">{p.description}</p>
                <p className="mt-2 font-mono text-xs text-foreground/40">{p.sizes.join(" · ")}</p>
              </div>
            </article>
          ))}
        </div>
        <Link
          href="/members/kit-builder"
          className="mt-10 inline-block rounded-full bg-[var(--accent)] px-7 py-3 font-bold uppercase tracking-wide text-black hover:opacity-80"
        >
          Kit zusammenstellen →
        </Link>
      </section>
    </div>
  );
}
