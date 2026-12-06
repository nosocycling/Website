import type { Metadata } from "next";
import { Suspense } from "react";
import { NotConfigured } from "@/components/community/ui";
import { formatDate, getOrderWindows, requireMember } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { KitBuilder } from "./KitBuilder";

export const metadata: Metadata = { title: "Kit Builder" };

export default function KitBuilderPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-6xl font-black uppercase tracking-tighter sm:text-8xl">Kit Builder</h1>
      <p className="mt-4 max-w-xl text-foreground/60">
        Jersey aus der einen Kollektion, Bib aus der anderen? Stell dir dein Kit zusammen.
      </p>
      <div className="mt-12">
        {isSupabaseConfigured() ? (
          <Suspense fallback={<p className="text-foreground/50">Lädt …</p>}>
            <MemberKitBuilder />
          </Suspense>
        ) : (
          <NotConfigured />
        )}
      </div>
    </div>
  );
}

async function MemberKitBuilder() {
  await requireMember();
  const { open, next } = await getOrderWindows();
  const label = open
    ? `${open.name} ist offen bis ${formatDate(open.closes_at)}.`
    : next
      ? `Bestellen geht ab ${formatDate(next.opens_at)} (${next.name}).`
      : "Bestellen geht, sobald das nächste Bestellfenster offen ist.";
  return <KitBuilder windowOpen={Boolean(open)} windowLabel={label} />;
}
