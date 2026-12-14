import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NotConfigured } from "@/components/community/ui";
import { ShareInvite } from "@/components/community/ShareInvite";
import { EVENTS } from "@/components/calendar/events";
import { getOrderWindows, getPointsAndRewards, requestTime, requireMember, windowUrgency, type OrderItem } from "@/lib/community";
import { describeItem } from "@/lib/order-items";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOut } from "../login/actions";
import { claimReward } from "./actions";

export const metadata: Metadata = { title: "Dein NOSO" };

/*
 * What a member sees after logging in, phone first: the order window (coloured by how much time is
 * left), their orders with everything in them, their invite link, the next rides and, small, points.
 */

export default function MembersPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pb-16 pt-8">
      {isSupabaseConfigured() ? (
        <Suspense fallback={<p className="text-foreground/50">Lädt …</p>}>
          <Dashboard />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </div>
  );
}

const TZ = "Europe/Zurich";
const dayFmt = new Intl.DateTimeFormat("de-CH", { weekday: "short", day: "numeric", month: "long", timeZone: TZ });
const shortFmt = new Intl.DateTimeFormat("de-CH", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

const TONES = {
  green: "bg-emerald-400 text-black",
  yellow: "bg-yellow-300 text-black",
  orange: "bg-orange-500 text-black",
  red: "bg-red-600 text-white",
} as const;

const STATUS: Record<string, { label: string; cls: string }> = {
  eingegangen: { label: "Ihgange", cls: "bg-neutral-200 text-neutral-800" },
  bestätigt: { label: "Bestätigt", cls: "bg-sky-200 text-sky-900" },
  bezahlt: { label: "Zahlt", cls: "bg-emerald-200 text-emerald-900" },
  versendet: { label: "Unterwegs", cls: "bg-[var(--accent)] text-black" },
  storniert: { label: "Storniert", cls: "bg-red-100 text-red-800 line-through" },
};

function left(days: number) {
  if (days < 1) return `Nume no ${Math.max(1, Math.round(days * 24))} Stund`;
  const d = Math.floor(days);
  return d === 1 ? "No 1 Tag" : `No ${d} Täg`;
}

async function Dashboard() {
  const member = await requireMember();
  const [{ open, next }, { points, rewards, claimed }, ordersRes] = await Promise.all([
    getOrderWindows(),
    getPointsAndRewards(member.id),
    createAdminClient()
      .from("order_requests")
      .select("id, items, status, created_at, note")
      .eq("member_id", member.id)
      .order("created_at", { ascending: false }),
  ]);
  const orders = (ordersRes.data ?? []) as { id: string; items: OrderItem[]; status: string; created_at: string; note: string | null }[];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const name = member.display_name || member.email.split("@")[0];

  const now = requestTime();
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(now); // YYYY-MM-DD
  const upcoming = EVENTS.filter((e) => (e.kind === "ride" || e.kind === "event") && e.date >= today).slice(0, 3);

  const reward = rewards[0];

  return (
    <div className="flex flex-col gap-10">
      <header>
        <p className="font-salted -rotate-2 text-2xl text-[var(--accent)]">hoi {name}</p>
        <h1 className="mt-1 text-[clamp(2.75rem,13vw,4.5rem)] font-black uppercase leading-[0.85] tracking-tighter">Dein NOSO</h1>
      </header>

      {/* order window */}
      {open ? (
        (() => {
          const u = windowUrgency(open.closes_at, now);
          return (
            <section aria-label="Bestellfenster" className={`rounded-3xl p-6 ${TONES[u.tone]}`}>
              <p className="text-xs font-bold uppercase tracking-widest opacity-70">Bstellfänschter offe · {open.name}</p>
              <p className="mt-2 text-3xl font-black uppercase leading-none tracking-tight">
                bis {dayFmt.format(new Date(open.closes_at))}
              </p>
              <p className="mt-1 font-semibold">{left(u.days)}</p>
              {open.note && <p className="mt-3 text-sm opacity-80">{open.note}</p>}
              <Link
                href="/members/kit-builder"
                className={`mt-5 inline-block rounded-full px-6 py-3 text-sm font-bold uppercase tracking-wide ${
                  u.tone === "red" ? "bg-white text-black" : "bg-neutral-950 text-white"
                }`}
              >
                Kit zämestelle
              </Link>
            </section>
          );
        })()
      ) : (
        <section aria-label="Bestellfenster" className="rounded-3xl bg-neutral-100 p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-foreground/50">Bstellfänschter zue</p>
          <p className="mt-2 text-2xl font-black uppercase leading-tight tracking-tight">
            {next ? `Nöchschts ab ${dayFmt.format(new Date(next.opens_at))}` : "Mir säged Bscheid"}
          </p>
          <Link href="/members/kit-builder" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
            Kit scho mal zämestelle
          </Link>
        </section>
      )}

      {/* orders */}
      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-black uppercase tracking-tight">Dini Bstellige</h2>
        {orders.length === 0 ? (
          <p className="text-foreground/60">No kei Bstellig. Wenn d’Bstellfänschter offe isch, chasch dis Kit zämestelle.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((o) => {
              const lines = o.items.map((it) => ({ ...it, ...describeItem(it.product) }));
              const total = lines.every((l) => l.price) ? lines.reduce((s, l) => s + (l.price ?? 0) * l.qty, 0) : null;
              const st = STATUS[o.status] ?? { label: o.status, cls: "bg-neutral-200" };
              return (
                <li key={o.id} className="rounded-3xl border border-foreground/10 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-foreground/50">{shortFmt.format(new Date(o.created_at))}</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${st.cls}`}>{st.label}</span>
                  </div>
                  <ul className="mt-3 flex flex-col divide-y divide-foreground/10">
                    {lines.map((l, i) => (
                      <li key={i} className="flex items-baseline justify-between gap-3 py-2">
                        <span>
                          <span className="font-semibold">{l.qty}× {l.name}</span>
                          {l.kit && <span className="text-foreground/60"> · {l.kit}</span>}
                          <span className="text-foreground/60"> · {l.size}</span>
                        </span>
                        {l.price && <span className="shrink-0 tabular-nums text-foreground/60">{l.price * l.qty}.–</span>}
                      </li>
                    ))}
                  </ul>
                  {total !== null && (
                    <p className="mt-2 flex justify-between border-t border-foreground/10 pt-3 font-bold">
                      <span>Total</span>
                      <span className="tabular-nums">CHF {total}.–</span>
                    </p>
                  )}
                  {o.note && <p className="mt-2 text-sm text-foreground/60">«{o.note}»</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* invite */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tight">Fründe ilade</h2>
          <p className="mt-1 text-foreground/60">
            Wer über din Link bitrittet, isch debi und chan bstelle.{" "}
            {member.invites_left > 0 ? (
              <>
                Du hesch no <strong className="text-foreground">{member.invites_left}</strong> Ihladig{member.invites_left === 1 ? "" : "e"}.
              </>
            ) : (
              <strong className="text-foreground">Dini Ihladige sind ufbrucht.</strong>
            )}
          </p>
        </div>
        {member.invites_left > 0 && <ShareInvite url={`${site}/join?von=${member.id}`} />}

        {/* points, kept small */}
        {reward && (
          <div className="flex items-center gap-4 rounded-2xl bg-neutral-100 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                <strong>{Math.min(points, reward.points_needed)}/{reward.points_needed} Pünkt</strong>
                <span className="text-foreground/60"> · {reward.name} gratis</span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/10">
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.min(100, (points / reward.points_needed) * 100)}%` }} />
              </div>
            </div>
            {claimed.get(reward.id) ? (
              <span className="text-xs font-bold uppercase text-foreground/60">
                {claimed.get(reward.id) === "versendet" ? "Unterwegs" : "Igelöst"}
              </span>
            ) : points >= reward.points_needed ? (
              <form action={claimReward}>
                <input type="hidden" name="reward_id" value={reward.id} />
                <button className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold uppercase text-black">Ilöse</button>
              </form>
            ) : null}
          </div>
        )}
        <p className="-mt-2 text-xs text-foreground/50">1 Punkt für jedi Person, wo sich über din Link ilogged.</p>
      </section>

      {/* next rides */}
      {upcoming.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-black uppercase tracking-tight">Nöchschti Rides</h2>
          <ul className="flex flex-col divide-y divide-foreground/10 border-y border-foreground/10">
            {upcoming.map((e) => (
              <li key={`${e.date}-${e.title}`} className="flex gap-4 py-3">
                <p className="w-20 shrink-0 text-sm font-bold uppercase leading-tight">
                  {dayFmt.format(new Date(`${e.date}T12:00:00`))}
                  {e.time && <span className="block font-normal text-foreground/50">{e.time}</span>}
                </p>
                <div className="min-w-0">
                  <p className="font-semibold">{e.title}</p>
                  {e.place && <p className="text-sm text-foreground/60">{e.place}</p>}
                </div>
              </li>
            ))}
          </ul>
          <Link href="/#kalender" className="self-start text-sm font-semibold underline underline-offset-4">
            Ganze Kalender
          </Link>
        </section>
      )}

      <footer className="flex items-center gap-6 border-t border-foreground/10 pt-6 text-sm">
        <span className="min-w-0 flex-1 truncate text-foreground/50">{member.email}</span>
        {member.is_admin && (
          <Link href="/members/admin" className="font-semibold underline underline-offset-4">
            Admin
          </Link>
        )}
        <form action={signOut}>
          <button className="text-foreground/60 underline underline-offset-4">Uslogge</button>
        </form>
      </footer>
    </div>
  );
}
