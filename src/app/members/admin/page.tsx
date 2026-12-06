import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessCodeForm, OrderWindowForm, RewardForm, RideForm } from "@/components/community/member-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { allProducts } from "@/data/collections";
import { formatDate, formatDateTime, getOrderWindows, getUpcomingRides, requireMember } from "@/lib/community";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { deleteRide, setClaimStatus, setOrderStatus } from "../actions";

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
  const [{ all }, rides, rewards, claims, codes, orders, members] = await Promise.all([
    getOrderWindows(),
    getUpcomingRides(),
    db.from("rewards").select("id, name, points_needed").order("points_needed"),
    db
      .from("reward_claims")
      .select("id, status, created_at, members(email), rewards(name)")
      .order("created_at", { ascending: false })
      .limit(100),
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
        <h2 className="text-2xl font-black uppercase">Rides</h2>
        <ul className="text-sm">
          {rides.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 border-b border-foreground/10 py-2">
              <span>
                <strong>{formatDateTime(r.starts_at)}</strong> · {r.title} · {r.meeting_point}
              </span>
              <form action={deleteRide}>
                <input type="hidden" name="id" value={r.id} />
                <button className="text-xs underline opacity-60">Löschen</button>
              </form>
            </li>
          ))}
        </ul>
        <RideForm />
      </section>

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
        <h2 className="text-2xl font-black uppercase">Belohnungen</h2>
        <ul className="text-sm opacity-70">
          {rewards.data?.map((r) => (
            <li key={r.id}>
              <strong>{r.name}</strong> · ab {r.points_needed} Punkten
            </li>
          ))}
        </ul>
        <RewardForm />
        <h3 className="mt-4 font-black uppercase">Eingelöst ({claims.data?.length ?? 0})</h3>
        <ul className="flex flex-col gap-2 text-sm">
          {claims.data?.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 border border-foreground/20 p-3">
              <span>
                {(c.rewards as unknown as { name: string } | null)?.name} ·{" "}
                {(c.members as unknown as { email: string } | null)?.email} · {formatDate(c.created_at)}
              </span>
              <form action={setClaimStatus} className="flex gap-2">
                <input type="hidden" name="id" value={c.id} />
                <select name="status" defaultValue={c.status} className="border border-current bg-background px-2 py-1">
                  <option>offen</option>
                  <option>versendet</option>
                </select>
                <button className="underline">Speichern</button>
              </form>
            </li>
          ))}
        </ul>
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
