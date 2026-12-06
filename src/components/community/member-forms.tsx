"use client";

import { useActionState, useState } from "react";
import {
  createAccessCode,
  createOrderWindow,
  createReward,
  createRide,
  inviteFriend,
  submitOrder,
  type FormState,
} from "@/app/members/actions";
import { Button, ErrorText, Field } from "./ui";

export function InviteForm({ invitesLeft, siteUrl }: { invitesLeft: number; siteUrl: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteFriend, {});
  const loginUrl = `${siteUrl}/login`;
  const message = `Du bist bei NOSO dabei! Log dich hier mit dieser E-Mail ein: ${loginUrl}`;

  if (invitesLeft <= 0 && !state.ok) return <p className="opacity-60">Du hast alle Einladungen verbraucht.</p>;

  return (
    <div className="flex flex-col gap-5">
      <form action={action} className="flex flex-col gap-5">
        <Field label="E-Mail deiner Freundin / deines Freundes" name="email" type="email" required />
        <ErrorText>{state.error}</ErrorText>
        <Button pending={pending}>Einladen</Button>
      </form>
      {state.ok && (
        <div className="flex flex-col gap-3 border-2 border-[var(--accent)] p-4 text-sm">
          <p>
            <strong>{state.ok}</strong> ist jetzt freigeschaltet. Schick ihr/ihm kurz den Link:
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              className="underline"
              href={`https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              Per WhatsApp senden
            </a>
            <a className="underline" href={`mailto:${state.ok}?subject=NOSO&body=${encodeURIComponent(message)}`}>
              Per Mail senden
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

type ProductOption = { id: string; name: string; collectionName: string; sizes: string[] };
type Line = { product: string; size: string; qty: number };

export function OrderForm({ products, initialIds }: { products: ProductOption[]; initialIds: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitOrder, {});
  const [lines, setLines] = useState<Line[]>(() =>
    initialIds.filter((id) => products.some((p) => p.id === id)).map((id) => ({ product: id, size: "", qty: 1 })),
  );
  const [adding, setAdding] = useState("");

  if (state.ok) return <p className="border-2 border-[var(--accent)] p-4">{state.ok}</p>;

  const update = (i: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="items" value={JSON.stringify(lines)} />
      {lines.length === 0 && <p className="opacity-60">Dein Kit ist leer. Füg unten Teile hinzu oder stell es im Kit Builder zusammen.</p>}
      <ul className="flex flex-col divide-y divide-current/20 border-y border-current/20">
        {lines.map((line, i) => {
          const p = products.find((x) => x.id === line.product)!;
          return (
            <li key={i} className="flex flex-wrap items-center gap-4 py-4">
              <div className="flex-1">
                <p className="font-bold uppercase">{p.name}</p>
                <p className="text-xs opacity-60">{p.collectionName}</p>
              </div>
              <select
                aria-label="Grösse"
                value={line.size}
                onChange={(e) => update(i, { size: e.target.value })}
                className="border border-current bg-background px-3 py-2"
                required
              >
                <option value="">Grösse</option>
                {p.sizes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <input
                aria-label="Menge"
                type="number"
                min={1}
                max={10}
                value={line.qty}
                onChange={(e) => update(i, { qty: Number(e.target.value) })}
                className="w-16 border border-current bg-background px-3 py-2"
              />
              <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} className="text-sm underline opacity-60">
                Entfernen
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-3">
        <select
          aria-label="Produkt hinzufügen"
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          className="flex-1 border border-current bg-background px-3 py-2"
        >
          <option value="">Teil hinzufügen …</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.collectionName}: {p.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!adding}
          onClick={() => {
            setLines((ls) => [...ls, { product: adding, size: "", qty: 1 }]);
            setAdding("");
          }}
          className="border border-current px-4 text-sm font-bold uppercase disabled:opacity-30"
        >
          +
        </button>
      </div>
      <label className="flex flex-col gap-2 text-xs font-bold uppercase tracking-widest">
        Bemerkung (optional)
        <textarea name="note" rows={3} className="border border-current bg-transparent p-3 text-base font-normal normal-case tracking-normal" />
      </label>
      <ErrorText>{state.error}</ErrorText>
      <Button pending={pending}>Bestellung abschicken</Button>
      <p className="text-xs opacity-60">Keine Zahlung auf der Webseite. Wir schicken dir nach Schluss des Fensters die Rechnung.</p>
    </form>
  );
}

export function AccessCodeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createAccessCode, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Name (z.B. Ride 14.03. Zürich)" name="label" required />
      <Field label="Code (leer = zufällig)" name="code" className="uppercase" />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Max. Nutzungen" name="max_uses" type="number" defaultValue={30} />
        <Field label="Gültig (Tage)" name="days" type="number" defaultValue={14} />
      </div>
      <ErrorText>{state.error}</ErrorText>
      {state.ok && (
        <p className="border-2 border-[var(--accent)] p-3">
          Neuer Code: <strong className="tracking-widest">{state.ok}</strong>
        </p>
      )}
      <Button pending={pending}>Code erstellen</Button>
    </form>
  );
}

export function OrderWindowForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createOrderWindow, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Name (z.B. Drop 01)" name="name" required />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Öffnet am" name="opens_at" type="date" required />
        <Field label="Schliesst am" name="closes_at" type="date" required />
      </div>
      <Field label="Hinweis (optional)" name="note" />
      <ErrorText>{state.error}</ErrorText>
      {state.ok && <p className="border-2 border-[var(--accent)] p-3">Fenster „{state.ok}“ gespeichert.</p>}
      <Button pending={pending}>Fenster anlegen</Button>
    </form>
  );
}

export function RideForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createRide, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Titel (z.B. Sunday Coffee Ride)" name="title" required />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Datum" name="date" type="date" required />
        <Field label="Startzeit" name="time" type="time" defaultValue="08:30" required />
      </div>
      <Field label="Treffpunkt" name="meeting_point" required />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Distanz (km)" name="distance_km" type="number" />
        <Field label="Tempo (z.B. 28 km/h, no drop)" name="pace" />
      </div>
      <Field label="Link zur Route (optional)" name="link" type="url" />
      <Field label="Hinweis (optional)" name="note" />
      <ErrorText>{state.error}</ErrorText>
      {state.ok && <p className="border-2 border-[var(--accent)] p-3">Ride „{state.ok}“ ist online.</p>}
      <Button pending={pending}>Ride eintragen</Button>
    </form>
  );
}

export function RewardForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createReward, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Belohnung (z.B. NOSO Bottle Special Edition)" name="name" required />
      <Field label="Benötigte Punkte" name="points_needed" type="number" defaultValue={5} required />
      <Field label="Beschreibung (optional)" name="description" />
      <ErrorText>{state.error}</ErrorText>
      {state.ok && <p className="border-2 border-[var(--accent)] p-3">„{state.ok}“ gespeichert.</p>}
      <Button pending={pending}>Belohnung anlegen</Button>
    </form>
  );
}
