-- Beispiel: Gründer als Admins eintragen und ersten Ride-Code + Bestell-Window anlegen.
-- E-Mails anpassen, dann im SQL Editor ausführen.

insert into public.members (email, display_name, joined_via, is_admin, invites_left)
values
  ('mick@example.com', 'Mick', 'founder', true, 100),
  ('rony@example.com', 'Rony', 'founder', true, 100),
  ('tim@example.com',  'Tim',  'founder', true, 100)
on conflict (email) do nothing;

insert into public.access_codes (code, label, max_uses, expires_at)
values ('NOSO-RIDE-01', 'Erster Group Ride', 30, now() + interval '14 days')
on conflict (code) do nothing;

insert into public.order_windows (name, opens_at, closes_at, note)
values ('Drop 01', now(), now() + interval '21 days', 'Lieferung ca. 8 Wochen nach Schluss des Windows.');
