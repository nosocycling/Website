"use client";

import Link from "next/link";
import { useState } from "react";
import { allProducts, categoryLabels, orderWindow, type Category } from "@/data/collections";
import { ImagePlaceholder } from "@/components/Placeholder";

const categories = Object.keys(categoryLabels) as Category[];

export function KitBuilder() {
  const [kit, setKit] = useState<Partial<Record<Category, string>>>({});

  const selected = categories
    .map((cat) => allProducts.find((p) => p.id === kit[cat]))
    .filter((p) => p !== undefined);

  const toggle = (cat: Category, id: string) =>
    setKit((k) => ({ ...k, [cat]: k[cat] === id ? undefined : id }));

  const orderHref = `/members/order?items=${selected.map((p) => p.id).join(",")}`;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
      <div className="space-y-12">
        {categories.map((cat) => {
          const options = allProducts.filter((p) => p.category === cat);
          if (options.length === 0) return null;
          return (
            <section key={cat}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-foreground/50">{categoryLabels[cat]}</h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {options.map((p) => {
                  const active = kit[cat] === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggle(cat, p.id)}
                      aria-pressed={active}
                      className={`rounded-2xl border p-2 text-left transition ${
                        active ? "border-[var(--accent)] bg-foreground/5" : "border-foreground/10 hover:border-foreground/40"
                      }`}
                    >
                      <ImagePlaceholder color={p.color} label={p.collectionName} className="aspect-square rounded-xl" />
                      <p className="mt-2 px-1 text-xs uppercase tracking-widest text-foreground/50">{p.collectionName}</p>
                      <p className="px-1 pb-1 font-bold">{p.name}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <aside className="h-fit rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-5 lg:sticky lg:top-24">
        <h2 className="text-2xl font-black uppercase tracking-tighter">Dein Kit</h2>
        {selected.length === 0 ? (
          <p className="mt-3 text-sm text-foreground/50">Wähl links pro Kategorie ein Teil aus. Du kannst Kollektionen mischen.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {selected.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="h-10 w-10 shrink-0 rounded-lg" style={{ background: p.color }} />
                <div className="text-sm">
                  <p className="text-foreground/50">{categoryLabels[p.category]} · {p.collectionName}</p>
                  <p className="font-bold">{p.name}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 border-t border-foreground/10 pt-5">
          {selected.length > 0 ? (
            <Link
              href={orderHref}
              className="block rounded-full bg-[var(--accent)] px-5 py-3 text-center font-bold uppercase tracking-wide text-black hover:opacity-80"
            >
              Dieses Kit bestellen
            </Link>
          ) : (
            <span className="block rounded-full bg-foreground/10 px-5 py-3 text-center font-bold uppercase tracking-wide text-foreground/40">
              Dieses Kit bestellen
            </span>
          )}
          <p className="mt-3 text-xs text-foreground/50">
            Nur für Community-Mitglieder. {orderWindow.open ? "Das Bestellfenster ist offen." : "Bestellen geht, sobald das nächste Bestellfenster offen ist."}
          </p>
        </div>
      </aside>
    </div>
  );
}
