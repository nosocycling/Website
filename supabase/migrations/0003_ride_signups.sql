-- NOSO: Anmeldungen für Rides und Events aus dem Kalender auf der Startseite (Vorname + Telefonnummer).
-- Im Supabase SQL Editor ausführen (nach 0002_rides_rewards.sql).
-- Geschrieben wird nur über den Server (Service-Role-Key), darum RLS an und keine Policies:
-- niemand kann die Nummern über die öffentliche API lesen oder schreiben.

create table if not exists public.ride_signups (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,              -- eventId() aus src/lib/ics.ts, z.B. "2026-12-27-sonntags-ride"
  event_date date not null,
  event_title text not null,
  first_name text not null check (char_length(first_name) between 1 and 60),
  phone text not null check (char_length(phone) between 6 and 25),
  created_at timestamptz not null default now(),
  unique (event_id, phone)             -- dieselbe Nummer nur einmal pro Termin
);

create index if not exists ride_signups_event_idx on public.ride_signups (event_date, event_id);

alter table public.ride_signups enable row level security;
