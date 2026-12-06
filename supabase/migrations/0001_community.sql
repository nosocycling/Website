-- NOSO Community: Mitglieder, Zugangscodes, Bestell-Windows, Bestellanfragen
-- Einmal im Supabase Dashboard ausführen: SQL Editor -> New query -> einfügen -> Run

create extension if not exists citext;

-- Zugangscodes, die nach einem Group Ride verteilt werden
create table if not exists public.access_codes (
  id uuid primary key default gen_random_uuid(),
  code citext unique not null,
  label text not null,                 -- z.B. "Group Ride 14.03. Zürich"
  max_uses int not null default 30,
  uses int not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Community-Mitglieder (wer drin ist, darf sich einloggen und bestellen)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  email citext unique not null,
  user_id uuid unique references auth.users(id) on delete set null,
  display_name text,
  joined_via text not null check (joined_via in ('founder', 'ride', 'invite')),
  invited_by uuid references public.members(id) on delete set null,
  access_code_id uuid references public.access_codes(id) on delete set null,
  invites_left int not null default 3,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- Bestell-Windows (2-3 pro Jahr)
create table if not exists public.order_windows (
  id uuid primary key default gen_random_uuid(),
  name text not null,                  -- z.B. "Drop 01 / Frühling 2027"
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  note text,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);

-- Bestellanfragen (keine Zahlung auf der Webseite, Rechnung kommt separat)
create table if not exists public.order_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  window_id uuid not null references public.order_windows(id) on delete restrict,
  items jsonb not null,                -- [{ "product": "...", "size": "M", "qty": 1 }]
  note text,
  status text not null default 'eingegangen'
    check (status in ('eingegangen', 'bestätigt', 'bezahlt', 'versendet', 'storniert')),
  created_at timestamptz not null default now()
);

-- Row Level Security: alles ist gesperrt, ausser was unten erlaubt wird.
-- Schreiben passiert nur über den Server der Webseite (Service Role Key).
alter table public.access_codes enable row level security;
alter table public.members enable row level security;
alter table public.order_windows enable row level security;
alter table public.order_requests enable row level security;

drop policy if exists "members read own row" on public.members;
create policy "members read own row" on public.members
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "anyone reads order windows" on public.order_windows;
create policy "anyone reads order windows" on public.order_windows
  for select to anon, authenticated using (true);

drop policy if exists "members read own orders" on public.order_requests;
create policy "members read own orders" on public.order_requests
  for select to authenticated using (
    member_id in (select id from public.members where user_id = auth.uid())
  );

-- Zähler für Zugangscodes atomar hochzählen (verhindert Doppelnutzung)
create or replace function public.claim_access_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  update public.access_codes
     set uses = uses + 1
   where code = p_code::citext
     and uses < max_uses
     and (expires_at is null or expires_at > now())
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.claim_access_code(text) from public, anon, authenticated;

-- Einladungs-Kontingent atomar runterzählen
create or replace function public.use_invite(p_member uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ok boolean;
begin
  update public.members set invites_left = invites_left - 1
   where id = p_member and invites_left > 0
  returning true into v_ok;
  return coalesce(v_ok, false);
end;
$$;

revoke all on function public.use_invite(uuid) from public, anon, authenticated;
