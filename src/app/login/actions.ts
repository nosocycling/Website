"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizeEmail } from "@/lib/community";

export type AuthState = {
  step: "email" | "code";
  email?: string;
  error?: string;
  next?: string;
};

const NOT_CONFIGURED = "Login ist noch nicht verbunden (Supabase-Keys fehlen).";

async function sendCode(email: string, next = "/members") {
  const supabase = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  return error;
}

/** Step 1 for existing members: email -> 6-digit code by mail. */
export async function requestLoginCode(_: AuthState, form: FormData): Promise<AuthState> {
  const next = safeNext(form.get("next"));
  if (!isSupabaseConfigured()) return { step: "email", error: NOT_CONFIGURED, next };
  const email = normalizeEmail(form.get("email"));
  if (!email) return { step: "email", error: "Bitte gib eine gültige E-Mail ein.", next };

  const admin = createAdminClient();
  const { data: member, error: dbError } = await admin.from("members").select("id").eq("email", email).maybeSingle();
  if (dbError) {
    console.error("members lookup failed", dbError);
    return { step: "email", email, next, error: "Datenbank nicht erreichbar. Bitte versuch es später nochmals." };
  }
  if (!member) {
    return {
      step: "email",
      email,
      next,
      error:
        "Diese E-Mail ist noch nicht in der Community. Komm an einen Group Ride oder lass dich von einem Mitglied einladen.",
    };
  }

  const error = await sendCode(email, next);
  if (error) return { step: "email", email, next, error: "Code konnte nicht gesendet werden. Versuch es in einer Minute nochmals." };
  return { step: "code", email, next };
}

/** Step 1 for new riders: access code from a group ride + email. */
export async function joinWithAccessCode(_: AuthState, form: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return { step: "email", error: NOT_CONFIGURED };
  const email = normalizeEmail(form.get("email"));
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!email) return { step: "email", error: "Bitte gib eine gültige E-Mail ein." };
  if (!code) return { step: "email", email, error: "Bitte gib deinen Zugangscode ein." };

  const admin = createAdminClient();
  const { data: existing } = await admin.from("members").select("id").eq("email", email).maybeSingle();

  if (!existing) {
    const { data: codeId } = await admin.rpc("claim_access_code", { p_code: code });
    if (!codeId) return { step: "email", email, error: "Dieser Code ist ungültig, abgelaufen oder schon aufgebraucht." };
    const { error } = await admin.from("members").insert({ email, joined_via: "ride", access_code_id: codeId });
    if (error) return { step: "email", email, error: "Das hat nicht geklappt. Bitte versuch es nochmals." };
  }

  const error = await sendCode(email);
  if (error) return { step: "email", email, error: "Code konnte nicht gesendet werden. Versuch es in einer Minute nochmals." };
  return { step: "code", email, next: "/members" };
}

/** Step 2: the 6-digit code from the email logs the member in. */
export async function verifyLoginCode(_: AuthState, form: FormData): Promise<AuthState> {
  const email = normalizeEmail(form.get("email"));
  const token = String(form.get("token") ?? "").replace(/\s/g, "");
  const next = safeNext(form.get("next"));
  if (!email) return { step: "email", error: "Bitte starte nochmals.", next };
  if (!/^\d{6,10}$/.test(token)) return { step: "code", email, next, error: "Der Code besteht aus Zahlen aus der E-Mail." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) return { step: "code", email, next, error: "Code falsch oder abgelaufen. Fordere einen neuen an." };

  redirect(next ?? "/members");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

function safeNext(raw: FormDataEntryValue | null) {
  const value = String(raw ?? "");
  return value.startsWith("/members") ? value : undefined;
}
