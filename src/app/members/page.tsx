import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InviteForm } from "@/components/community/member-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { allProducts } from "@/data/collections";
import { formatDate, getOrderWindows, getPointsAndRewards, requireMember } from "@/lib/community";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOut } from "../login/actions";
import { claimReward } from "./actions";

export const metadata: Metadata = { title: "Members" };

export default function MembersPage() {
  return (
    <PageShell kicker="Members only" title="Dein NOSO">
      {isSupabaseConfigured() ? (
        <Suspense fallback={<p className="opacity-60">Lädt …</p>}>
          <Dashboard />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </PageShell>
  );
}

async function Dashboard() {
  const member = await requireMember();
  const [{ open, next }, { points, rewards, claimed }] = await Promise.all([
    getOrderWindows(),
    getPointsAndRewards(member.id),
  ]);
  const { data: orders } = await createAdminClient()
    .from("order_requests")
    .select("id, items, status, created_at")
    .eq("member_id", member.id)
    .order("created_at", { ascending: false });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <div className="flex flex-col gap-14">
      <p className="opacity-70">
        Eingeloggt als <strong>{member.email}</strong>
      </p>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Bestellfenster</h2>
        {open ? (
          <>
            <p>
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
              <strong>{open.name}</strong> ist offen bis {formatDate(open.closes_at)}.
            </p>
            {open.note && <p className="text-sm opacity-60">{open.note}</p>}
            <Link
              href="/members/order"
              className="self-start bg-[var(--accent)] px-6 py-4 text-sm font-black uppercase tracking-widest text-black"
            >
              Jetzt bestellen
            </Link>
          </>
        ) : next ? (
          <p>
            Gerade geschlossen. Nächstes Fenster: <strong>{next.name}</strong> ab {formatDate(next.opens_at)}.
          </p>
        ) : (
          <p className="opacity-70">Gerade geschlossen. Wir sagen Bescheid, wenn das nächste Fenster öffnet.</p>
        )}
      </section>

      {orders && orders.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-black uppercase">Deine Bestellungen</h2>
          <ul className="flex flex-col gap-3">
            {orders.map((o) => (
              <li key={o.id} className="border border-current/30 p-4 text-sm">
                <p className="mb-2 text-xs uppercase tracking-widest opacity-60">
                  {formatDate(o.created_at)} · {o.status}
                </p>
                {(o.items as { product: string; size: string; qty: number }[]).map((it, i) => (
                  <p key={i}>
                    {it.qty}× {allProducts.find((p) => p.id === it.product)?.name ?? it.product} ({it.size})
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Jemanden einladen</h2>
        <p className="opacity-70">
          Du kannst noch <strong>{member.invites_left}</strong> Person{member.invites_left === 1 ? "" : "en"} in die
          Community holen. Sie kann sich danach mit ihrer E-Mail einloggen und bestellen.
        </p>
        <InviteForm invitesLeft={member.invites_left} siteUrl={siteUrl} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase">Deine Punkte: {points}</h2>
        <p className="opacity-70">
          Für jede Person, die du einlädst und die sich einloggt, bekommst du 1 Punkt. Mit genug Punkten schaltest du
          Sachen frei.
        </p>
        <ul className="flex flex-col gap-3">
          {rewards.map((r) => {
            const status = claimed.get(r.id);
            const unlocked = points >= r.points_needed;
            return (
              <li key={r.id} className="flex flex-col gap-3 border border-current/30 p-4">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-bold uppercase">{r.name}</p>
                  <p className="text-sm opacity-60">
                    {Math.min(points, r.points_needed)}/{r.points_needed}
                  </p>
                </div>
                {r.description && <p className="text-sm opacity-60">{r.description}</p>}
                <div className="h-1.5 w-full bg-current/10">
                  <div
                    className="h-full bg-[var(--accent)]"
                    style={{ width: `${Math.min(100, (points / r.points_needed) * 100)}%` }}
                  />
                </div>
                {status ? (
                  <p className="text-sm">{status === "versendet" ? "Ist unterwegs zu dir." : "Eingelöst, wir melden uns."}</p>
                ) : unlocked ? (
                  <form action={claimReward}>
                    <input type="hidden" name="reward_id" value={r.id} />
                    <button className="bg-[var(--accent)] px-5 py-2 text-sm font-black uppercase tracking-widest text-black">
                      Einlösen
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex gap-6 text-sm">
        {member.is_admin && (
          <Link href="/members/admin" className="underline">
            Admin
          </Link>
        )}
        <form action={signOut}>
          <button className="underline opacity-60">Ausloggen</button>
        </form>
      </div>
    </div>
  );
}
