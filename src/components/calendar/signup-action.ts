"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { eventId } from "@/lib/ics";
import { EVENTS } from "./events";

/*
 * Sign up for a ride or an event from the calendar: first name and phone number go to the table ride_signups
 * (supabase/migrations/0003_ride_signups.sql). Only the server writes there (service role key).
 */

export type SignupState = { ok?: boolean; error?: string; name?: string; phone?: string };

/** keeps "+41 79 123 45 67", "079 123 45 67" etc. readable, only digits, spaces and a leading + */
function cleanPhone(raw: string) {
  const s = raw.replace(/[^\d+ ]/g, "").replace(/\s+/g, " ").trim();
  const digits = s.replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 15) return null;
  if (s.indexOf("+") > 0) return null;
  return s;
}

export async function signUpForRide(_prev: SignupState, form: FormData): Promise<SignupState> {
  if (form.get("website")) return { ok: true }; // honeypot: bots fill every field
  const id = String(form.get("event") ?? "");
  const name = String(form.get("first_name") ?? "").trim().slice(0, 60);
  const rawPhone = String(form.get("phone") ?? "").slice(0, 30);
  const phone = cleanPhone(rawPhone);
  const back = { name, phone: rawPhone }; // what was typed, so the form keeps it after an error

  const event = EVENTS.find((e) => eventId(e) === id);
  if (!event || (event.kind !== "ride" && event.kind !== "event")) return { ...back, error: "Dä Termin gits nöd (meh)." };
  if (!name) return { ...back, error: "Wie heissisch?" };
  if (!phone) return { ...back, error: "Die Nummer stimmt nöd ganz. Zum Bispil 079 123 45 67." };
  if (!isSupabaseConfigured()) return { ...back, error: "Aamäldig isch no nöd verbunde. Probier's spöter nomal." };

  const { error } = await createAdminClient().from("ride_signups").insert({
    event_id: id,
    event_date: event.date,
    event_title: event.title,
    first_name: name,
    phone,
  });
  if (error?.code === "23505") return { ok: true, name }; // already signed up with this number: fine
  if (error) {
    console.error("ride signup", error.message);
    return { ...back, error: "Hät nöd klappt. Probier's spöter nomal." };
  }
  return { ok: true, name };
}
