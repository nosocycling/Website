import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessCodeForm, OrderWindowForm } from "@/components/community/member-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { allProducts } from "@/data/collections";
import { formatDate, getOrderWindows, requireMember } from "@/lib/community";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { setOrderStatus } from "../actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

const STATUSES = ["eingegangen", "bestätigt", "bezahlt", "versendet", "storniert"];

export default function AdminPage() {
  return (
    <PageShell kicker="Crew only" title="Admin">
      {isSupabaseConfigured() ? (
        <Suspense fallback={<p className="opacity-60">Lädt …</p>}>
          <Admin />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </PageShell>
  );
}

async function Admin() {
  const member = await requireMember();
  if (!member.is_admin) return <p>Nur für die NOSO-Crew.</p>;

  const db = createAdminClient();
  const [{ all }, codes, orders, members] = await Promise.all([
    getOrderWindows(),
    db.from("access_codes").select("code, label, uses, max_uses, expires_at").order("created_at", { ascending: false }).limit(10),
    db
      .from("order_requests")
      .select("id, items, note, status, created_at, members(email), order_windows(name)")
      .order("created_at", { ascending: false })
      .limit(200),
    db.from("members").select("id", { count: "exact", head: true }),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <p className="opacity-70">{members.count ?? 0} Mitglieder in der Community.</p>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Ride-Code erstellen</h2>
        <AccessCodeForm />
        <ul className="text-sm opacity-70">
          {codes.data?.map((c) => (
            <li key={c.code}>
              <strong className="tracking-widest">{c.code}</strong> · {c.label} · {c.uses}/{c.max_uses}
              {c.expires_at && ` · bis ${formatDate(c.expires_at)}`}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Bestellfenster</h2>
        <ul className="text-sm opacity-70">
          {all.map((w) => (
            <li key={w.id}>
              <strong>{w.name}</strong>: {formatDate(w.opens_at)} bis {formatDate(w.closes_at)}
            </li>
          ))}
        </ul>
        <OrderWindowForm />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Bestellungen ({orders.data?.length ?? 0})</h2>
        <ul className="flex flex-col gap-3 text-sm">
          {orders.data?.map((o) => {
            const email = (o.members as unknown as { email: string } | null)?.email;
            const windowName = (o.order_windows as unknown as { name: string } | null)?.name;
            return (
              <li key={o.id} className="flex flex-col gap-2 border border-current/30 p-4">
                <p className="text-xs uppercase tracking-widest opacity-60">
                  {windowName} · {formatDate(o.created_at)} · {email}
                </p>
                {(o.items as { product: string; size: string; qty: number }[]).map((it, i) => (
                  <p key={i}>
                    {it.qty}× {allProducts.find((p) => p.id === it.product)?.name ?? it.product} ({it.size})
                  </p>
                ))}
                {o.note && <p className="italic opacity-70">„{o.note}“</p>}
                <form action={setOrderStatus} className="flex gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <select name="status" defaultValue={o.status} className="border border-current bg-background px-2 py-1">
                    {STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button className="underline">Speichern</button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
