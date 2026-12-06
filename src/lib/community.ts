import "server-only";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";

export type Member = {
  id: string;
  email: string;
  display_name: string | null;
  joined_via: "founder" | "ride" | "invite";
  invites_left: number;
  is_admin: boolean;
};

export type OrderWindow = {
  id: string;
  name: string;
  opens_at: string;
  closes_at: string;
  note: string | null;
};

export type OrderItem = { product: string; size: string; qty: number };

export function normalizeEmail(raw: FormDataEntryValue | null) {
  const email = String(raw ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

/** The logged-in member, or null. Links the auth user to the member row on first login. */
export async function getCurrentMember(): Promise<Member | null> {
  await io(); // session checks compare token expiry with the current time
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  const email = typeof data?.claims?.email === "string" ? data.claims.email.toLowerCase() : null;
  if (!userId || !email) return null;

  const admin = createAdminClient();
  const fields = "id, email, display_name, joined_via, invites_left, is_admin";
  const { data: byUser } = await admin.from("members").select(fields).eq("user_id", userId).maybeSingle();
  if (byUser) return byUser as Member;

  // First login: attach the login to the member row that matches the email.
  const { data: linked } = await admin
    .from("members")
    .update({ user_id: userId })
    .eq("email", email)
    .is("user_id", null)
    .select(fields)
    .maybeSingle();
  return (linked as Member) ?? null;
}

/** Use in pages and actions of the members area. */
export async function requireMember(): Promise<Member> {
  const member = await getCurrentMember();
  if (!member) redirect("/login");
  return member;
}

export async function getOrderWindows() {
  const admin = createAdminClient();
  const { data } = await admin
    .from("order_windows")
    .select("id, name, opens_at, closes_at, note")
    .order("opens_at", { ascending: true });
  const windows = (data ?? []) as OrderWindow[];
  await io(); // the current time must be read per request, not at build time
  const now = Date.now();
  const open = windows.find((w) => Date.parse(w.opens_at) <= now && now < Date.parse(w.closes_at)) ?? null;
  const next = windows.find((w) => Date.parse(w.opens_at) > now) ?? null;
  return { open, next, all: windows };
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("de-CH", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Zurich",
  }).format(new Date(iso));
}
