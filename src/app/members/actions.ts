"use server";

import { revalidatePath } from "next/cache";
import { allProducts } from "@/data/collections";
import { getOrderWindows, getPointsAndRewards, normalizeEmail, requireMember, type OrderItem } from "@/lib/community";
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

/** A member redeems a reward once they have enough points. */
export async function claimReward(form: FormData) {
  const member = await requireMember();
  const rewardId = String(form.get("reward_id") ?? "");
  const { points, rewards, claimed } = await getPointsAndRewards(member.id);
  const reward = rewards.find((r) => r.id === rewardId);
  if (!reward || claimed.has(reward.id) || points < reward.points_needed) return;
  await createAdminClient().from("reward_claims").insert({ member_id: member.id, reward_id: reward.id });
  revalidatePath("/members");
}

export async function createRide(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const title = String(form.get("title") ?? "").trim();
  const meetingPoint = String(form.get("meeting_point") ?? "").trim();
  const startsAt = zurichDateTime(form.get("date"), form.get("time"));
  if (!title || !meetingPoint || !startsAt) return { error: "Titel, Datum, Zeit und Treffpunkt ausfüllen." };
  const distance = Number(form.get("distance_km"));
  const { error } = await createAdminClient().from("rides").insert({
    title,
    meeting_point: meetingPoint,
    starts_at: startsAt,
    distance_km: Number.isFinite(distance) && distance > 0 ? Math.round(distance) : null,
    pace: String(form.get("pace") ?? "").trim() || null,
    link: String(form.get("link") ?? "").trim() || null,
    note: String(form.get("note") ?? "").trim() || null,
  });
  if (error) return { error: "Fehler beim Speichern." };
  revalidatePath("/rides");
  revalidatePath("/members/admin");
  return { ok: title };
}

export async function deleteRide(form: FormData) {
  await requireAdmin();
  await createAdminClient().from("rides").delete().eq("id", String(form.get("id") ?? ""));
  revalidatePath("/rides");
  revalidatePath("/members/admin");
}

export async function createReward(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const points = Number(form.get("points_needed"));
  if (!name || !Number.isInteger(points) || points < 1) return { error: "Name und Punkte (ganze Zahl) ausfüllen." };
  const { error } = await createAdminClient().from("rewards").insert({
    name,
    points_needed: points,
    description: String(form.get("description") ?? "").trim() || null,
  });
  if (error) return { error: "Fehler beim Speichern." };
  revalidatePath("/members", "layout");
  return { ok: name };
}

export async function setClaimStatus(form: FormData) {
  await requireAdmin();
  await createAdminClient()
    .from("reward_claims")
    .update({ status: String(form.get("status") ?? "offen") })
    .eq("id", String(form.get("id") ?? ""));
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
  return zurichDateTime(raw, "00:00");
}

/** Date + "08:30" (Zurich local time) -> ISO timestamp. */
function zurichDateTime(rawDate: FormDataEntryValue | null, rawTime: FormDataEntryValue | null) {
  const value = String(rawDate ?? "");
  const time = String(rawTime ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const utcGuess = new Date(`${value}T${time}:00Z`);
  // Zurich is UTC+1 or UTC+2: find the offset at that moment and shift back.
  const zurichHour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Zurich" }).format(utcGuess),
  );
  const offset = (zurichHour - utcGuess.getUTCHours() + 24) % 24;
  return new Date(utcGuess.getTime() - offset * 3_600_000).toISOString();
}
