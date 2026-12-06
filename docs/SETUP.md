# NOSO Website: Setup (Community-Login & Bestellungen)

Dieser Teil der Webseite braucht **Supabase** (Datenbank + Login). Ohne Supabase läuft die
Webseite trotzdem, nur Login/Join/Members zeigen dann einen Hinweis.

## Wie der Login funktioniert

- **/join**: Wer an einem Group Ride war, bekommt einen Zugangscode (z.B. `NOSO-7KQ2PX`).
  Code + E-Mail eingeben, dann kommt ein 6-stelliger Login-Code per Mail.
- **/login**: Mitglieder geben ihre E-Mail ein und bekommen einen Login-Code. Kein Passwort.
  Wir nutzen bewusst einen Code statt eines Links, weil viele Leute über den Instagram-Browser
  kommen und ein Link aus dem Mail-Programm dort nicht funktionieren würde.
- **/members**: Bestellfenster-Status, eigene Bestellungen, Freunde per E-Mail einladen (3 pro Person).
- **/members/order**: Kit bestellen, nur wenn ein Bestellfenster offen ist. Keine Zahlung,
  ihr schickt danach eine Rechnung (z.B. TWINT/Überweisung). Der Kit Builder verlinkt hierhin.
- **/members/admin**: Nur für Admins: Ride-Codes erstellen, Bestellfenster anlegen,
  Bestellungen sehen und Status setzen.

## 1. Supabase-Projekt anlegen

1. Auf https://supabase.com mit GitHub einloggen, "New project", Region **Central EU (Frankfurt)**.
2. Datenbank-Passwort sicher speichern (Passwort-Manager).
3. **SQL Editor** → New query → Inhalt von `supabase/migrations/0001_community.sql` einfügen → Run.
4. `supabase/seed.example.sql` öffnen, eure echten E-Mails eintragen, im SQL Editor ausführen.
   Damit seid ihr drei Admins und es gibt einen ersten Ride-Code und ein Test-Bestellfenster.
5. Rony und Tim einladen: Organization → Team → Invite.

## 2. Login-Mail auf Code umstellen

Authentication → **Emails** (Templates) → **Magic Link**: Text ersetzen, z.B.

```html
<h2>Dein NOSO Login-Code</h2>
<p>Gib diesen Code auf der Webseite ein:</p>
<p style="font-size:32px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
```

Dasselbe beim Template **Confirm signup** (wird beim allerersten Login benutzt).

Wichtig vor dem Launch: Der eingebaute Mail-Versand von Supabase schafft nur sehr wenige
Mails pro Stunde. Unter Authentication → **SMTP Settings** einen eigenen Versender eintragen
(z.B. Resend, mit Absender `login@eure-domain`).

## 3. Keys eintragen

Supabase → Project Settings → **API Keys**:

| Variable | Wo in Supabase | Geheim? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | nein |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable / anon key | nein |
| `SUPABASE_SERVICE_ROLE_KEY` | secret / service_role key | **JA** |
| `NEXT_PUBLIC_SITE_URL` | eure Domain, lokal `http://localhost:3000` | nein |

- **Lokal**: `.env.example` kopieren nach `.env.local` und ausfüllen. `.env.local` wird nie committed.
- **Vercel**: Project → Settings → Environment Variables, dieselben vier eintragen, dann neu deployen.

## 4. Lokal starten

```bash
npm install
npm run dev
```

Dann http://localhost:3000/join öffnen.

## Datenbank-Übersicht

- `members`: wer in der Community ist (E-Mail, wie beigetreten, wer eingeladen hat, Einladungen übrig, Admin ja/nein)
- `access_codes`: Ride-Codes mit max. Nutzungen und Ablaufdatum
- `order_windows`: Bestellfenster mit Start und Ende
- `order_requests`: Bestellungen (Produkte als Liste, Status)

Alle Tabellen sind mit Row Level Security gesperrt; geschrieben wird nur über den Server der Webseite.
