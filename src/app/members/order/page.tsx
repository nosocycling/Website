import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderForm } from "@/components/community/member-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { allProducts } from "@/data/collections";
import { formatDate, getOrderWindows, requireMember } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Bestellen" };

export default function OrderPage({ searchParams }: PageProps<"/members/order">) {
  return (
    <PageShell kicker="Members only" title="Dein Kit bestellen">
      {isSupabaseConfigured() ? (
        <Suspense fallback={<p className="opacity-60">Lädt …</p>}>
          <Order searchParams={searchParams} />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </PageShell>
  );
}

async function Order({ searchParams }: Pick<PageProps<"/members/order">, "searchParams">) {
  await requireMember();
  const { open, next } = await getOrderWindows();
  if (!open) {
    return (
      <div className="flex flex-col gap-4">
        <p>
          Gerade ist kein Bestellfenster offen.
          {next && ` Das nächste („${next.name}“) öffnet am ${formatDate(next.opens_at)}.`}
        </p>
        <Link href="/members/kit-builder" className="underline">
          Kit schon mal zusammenstellen
        </Link>
      </div>
    );
  }

  const { items } = await searchParams;
  const ids = typeof items === "string" ? items.split(",").filter(Boolean) : [];
  const products = allProducts.map(({ id, name, collectionName, sizes }) => ({ id, name, collectionName, sizes }));

  return (
    <div className="flex flex-col gap-6">
      <p className="opacity-70">
        {open.name} ist offen bis {formatDate(open.closes_at)}.
      </p>
      <OrderForm products={products} initialIds={ids} />
    </div>
  );
}
