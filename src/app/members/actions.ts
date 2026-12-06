"use server";

import { revalidatePath } from "next/cache";
import { allProducts } from "@/data/collections";
import { getOrderWindows, normalizeEmail, requireMember, type OrderItem } from "@/lib/community";
import { createAdminClient } from "@/lib/supabase/admin";

export type FormState = { ok?: string; error?: string };

/** A member invites a friend by email. The friend can then log in at /login. */
export async function inviteFriend(_: FormState, form: FormData): Promise<FormState> {
  const member = await requireMember();
  const email = normalizeEmail(form.get("email"));
  if (!email) return { error: "Bitte gib eine gültige E-Mail ein." };

  const admin = createAdminClient();
  const { data: existing } = await admin.from("members").select("id").eq("email", email).maybeSingle();
  if (existing) return { error: "Diese Person ist schon in der Community." };

  const { data: allowed } = await admin.rpc("use_invite", { p_member: member.id });
  if (!allowed) return { error: "Du hast keine Einladungen mehr übrig." };

  const { error } = await admin.from("members").insert({ email, joined_via: "invite", invited_by: member.id });
  if (error) {
    await admin.from("members").update({ invites_left: member.invites_left }).eq("id", member.id);
    return { error: "Das hat nicht geklappt. Bitte versuch es nochmals." };
  }

  revalidatePath("/members");
  return { ok: email };
}

/** Sends an order request for the currently open window. No payment happens here. */
export async function submitOrder(_: FormState, form: FormData): Promise<FormState> {
  const member = await requireMember();
  const { open } = await getOrderWindows();
  if (!open) return { error: "Gerade ist kein Bestellfenster offen." };

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("items") ?? "[]"));
  } catch {
    return { error: "Ungültige Bestellung." };
  }
  if (!Array.isArray(raw) || raw.length === 0) return { error: "Dein Kit ist noch leer." };

  const items: OrderItem[] = [];
  for (const entry of raw as Record<string, unknown>[]) {
    const product = allProducts.find((p) => p.id === entry.product);
    const size = String(entry.size ?? "");
    const qty = Number(entry.qty);
    if (!product) return { error: "Ein Produkt gibt es nicht (mehr)." };
    if (!product.sizes.includes(size)) return { error: `Bitte wähle eine Grösse für ${product.name}.` };
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return { error: "Menge muss zwischen 1 und 10 sein." };
    items.push({ product: product.id, size, qty });
  }

  const note = String(form.get("note") ?? "").slice(0, 1000) || null;
  const admin = createAdminClient();
  const { error } = await admin.from("order_requests").insert({
    member_id: member.id,
    window_id: open.id,
    items,
    note,
  });
  if (error) return { error: "Bestellung konnte nicht gespeichert werden. Bitte versuch es nochmals." };

  revalidatePath("/members");
  return { ok: "Danke! Deine Bestellung ist eingegangen. Du bekommst die Rechnung per Mail." };
}

async function requireAdmin() {
  const member = await requireMember();
  if (!member.is_admin) throw new Error("Nur für Admins.");
  return member;
}

export async function createAccessCode(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const label = String(form.get("label") ?? "").trim();
  const code = String(form.get("code") ?? "").trim().toUpperCase() || randomCode();
  const maxUses = Number(form.get("max_uses") ?? 30);
  const days = Number(form.get("days") ?? 14);
  if (!label) return { error: "Bitte gib dem Code einen Namen (z.B. Ride + Datum)." };

  const { error } = await createAdminClient().from("access_codes").insert({
    code,
    label,
    max_uses: Number.isFinite(maxUses) && maxUses > 0 ? maxUses : 30,
    expires_at: new Date(Date.now() + (days > 0 ? days : 14) * 86_400_000).toISOString(),
  });
  if (error) return { error: error.code === "23505" ? "Diesen Code gibt es schon." : "Fehler beim Speichern." };
  revalidatePath("/members/admin");
  return { ok: code };
}

export async function createOrderWindow(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const opensAt = zurichDate(form.get("opens_at"));
  const closesAt = zurichDate(form.get("closes_at"));
  if (!name || !opensAt || !closesAt) return { error: "Name, Start und Ende ausfüllen." };
  if (closesAt <= opensAt) return { error: "Das Ende muss nach dem Start sein." };

  const { error } = await createAdminClient().from("order_windows").insert({
    name,
    opens_at: opensAt,
    closes_at: closesAt,
    note: String(form.get("note") ?? "").trim() || null,
  });
  if (error) return { error: "Fehler beim Speichern." };
  revalidatePath("/members", "layout");
  return { ok: name };
}

export async function setOrderStatus(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  await createAdminClient().from("order_requests").update({ status }).eq("id", id);
  revalidatePath("/members/admin");
}

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "NOSO-";
  for (let i = 0; i < 6; i++) out += chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  return out;
}

/** "2027-03-01" (date input) -> ISO at midnight Zurich time. */
function zurichDate(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const utcGuess = new Date(`${value}T00:00:00Z`);
  const zurichHour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Zurich" }).format(utcGuess),
  );
  return new Date(utcGuess.getTime() - zurichHour * 3_600_000).toISOString();
}
