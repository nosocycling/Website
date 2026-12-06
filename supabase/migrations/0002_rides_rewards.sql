-- NOSO: Ride-Daten (öffentlich) und Punkte/Belohnungen für Einladungen
-- Im Supabase SQL Editor ausführen (nach 0001_community.sql).

create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  title text not null,                 -- z.B. "Sunday Coffee Ride"
  meeting_point text not null,         -- z.B. "Bellevue, Zürich"
  distance_km int,
  pace text,                           -- z.B. "28-30 km/h, no drop"
  link text,                           -- z.B. Strava-Route
  note text,
  created_at timestamptz not null default now()
);

-- Belohnungen, die man mit Einladungs-Punkten freischaltet
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  name text not null,                  -- z.B. "NOSO Bottle Special Edition"
  description text,
  points_needed int not null check (points_needed > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Wer welche Belohnung eingelöst hat (jede nur einmal pro Mitglied)
create table if not exists public.reward_claims (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  status text not null default 'offen' check (status in ('offen', 'versendet')),
  created_at timestamptz not null default now(),
  unique (member_id, reward_id)
);

alter table public.rides enable row level security;
alter table public.rewards enable row level security;
alter table public.reward_claims enable row level security;

drop policy if exists "anyone reads rides" on public.rides;
create policy "anyone reads rides" on public.rides for select to anon, authenticated using (true);

-- Mehr Einladungen pro Person, damit sich Punkte sammeln lohnt
alter table public.members alter column invites_left set default 10;

-- Beispiel-Belohnung (anpassen oder löschen)
insert into public.rewards (name, description, points_needed)
select 'NOSO Bottle Special Edition', 'Gratis Trinkflasche in limitierter Edition.', 5
where not exists (select 1 from public.rewards);
