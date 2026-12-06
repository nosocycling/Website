# Übergabe an Rony: Stand der NOSO-Webseite (6.12.2026)

Hoi Rony! Hier steht, was es schon gibt und wie du die Seite bei dir startest.

## Stack
- **Next.js 16.5** (App Router, `src/app`), React 19, Tailwind 4, TypeScript.
  Achtung: Next 16 hat neue Regeln (`proxy.ts` statt Middleware, Cache Components). Lies `AGENTS.md`.
- **Supabase** für Login und Datenbank. Mick hat das Projekt angelegt und dich ins Team eingeladen.
- **Vercel** ist noch nicht verbunden.

## Branch
Alles liegt auf dem Arbeits-Branch **`claude/project-thread-c01v2z`**. `main` ist noch das leere Startgerüst.

## Struktur
**Öffentlich:** Startseite `/`, `/lookbook`, `/lookbook/[collection]`, `/rides` (Ride-Daten aus der DB), `/faq`, `/join` (Ride-Code), `/login`.

**Members** (`/members/*`, `src/proxy.ts` leitet nicht eingeloggte Besucher zum Login):
- `/members`: Bestellfenster-Status, eigene Bestellungen, Freunde einladen, Punkte und Belohnungen
- `/members/kit-builder`: Kit zusammenstellen, verlinkt aufs Bestellformular
- `/members/order`: Bestellung, nur wenn ein Bestellfenster offen ist (keine Zahlung)
- `/members/admin`: nur für `members.is_admin`: Rides, Ride-Codes, Bestellfenster, Belohnungen, Bestellungen

**Wichtige Dateien**
- `src/data/collections.ts`: Kollektionen und Produkte (noch Platzhalter)
- `src/lib/community.ts`: Datenzugriff (Mitglied, Bestellfenster, Rides, Punkte)
- `src/app/login/actions.ts`, `src/app/members/actions.ts`: Server Actions
- `supabase/migrations/`: SQL-Schema (`0001` ist in Supabase ausgeführt, `0002` noch nicht)
- `docs/SETUP.md`: Supabase-Setup im Detail

## Login-Logik
- Nur E-Mails aus der Tabelle `members` können sich einloggen.
- Reinkommen geht auf zwei Wegen: Ride-Code auf `/join` oder Einladung durch ein Mitglied.
- Login per E-Mail (Supabase OTP). Solange kein eigenes SMTP eingerichtet ist, kommt der Standard-Link von Supabase, ausgewertet in `/auth/callback`. Der Link muss im selben Browser geöffnet werden.
- Später mit eigenem SMTP (z.B. Resend) bauen wir die Mail-Vorlage auf `{{ .Token }}` um, damit man stattdessen einen 6-stelligen Code eintippt.
- Punkte: 1 Punkt pro eingeladener Person, die sich mindestens einmal eingeloggt hat.
- Alle Schreibzugriffe laufen über den Server mit dem Service-Role-Key, und RLS ist überall aktiv.

## Lokal starten
```bash
gh repo clone nosocycling/Website noso-next
cd noso-next
git checkout claude/project-thread-c01v2z
npm install
cp .env.example .env.local   # Werte aus Supabase → Project Settings → API Keys
npm run dev                  # http://localhost:3000
```
In `.env.local` gehören die Project URL (ohne `/rest/v1`), der Publishable Key und der Secret Key.
Den Secret Key nie committen. `.env.local` ist in `.gitignore`.

Damit du dich auch einloggen kannst: Deine E-Mail ist schon als Admin in `members` eingetragen.

## Nur auf Micks Mac (noch nicht im Repo)
- Web-taugliche Bilder in `~/noso-next-assets/`:
  - Logos (`brand/`)
  - 13 Kit-Mockups und 2 Renders (`kits/`)
  - 263 Shooting-Fotos (`shoot/`) mit Übersicht `contact-sheet.html`
- `.env.local` mit den Schlüsseln (bleibt bewusst lokal)

## Nächste Schritte
1. `supabase/migrations/0002_rides_rewards.sql` in Supabase ausführen (Rides, Belohnungen).
2. Echte Kollektionen, Kits und Fotos ins Lookbook (`src/data/collections.ts`, `public/lookbook/`).
3. Design an das Design-Booklet anpassen (Farben, Schriften). Aktuell: weiss, Akzent Pink #F15374.
4. Eigenes SMTP (Resend) und NOSO-Login-Mail mit Code.
5. Vercel verbinden, Env-Variablen dort eintragen, Domain aufschalten.
6. Banner „Bestellfenster“ oben aus der Datenbank lesen (ist noch statisch).
