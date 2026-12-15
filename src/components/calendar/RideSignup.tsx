"use client";

import { useActionState, useEffect, useRef } from "react";
import type { CalEvent } from "./events";
import { signUpForRide, type SignupState } from "./signup-action";

/*
 * "Sign up" for a ride or an event in the calendar: a button that opens a small window (native <dialog>)
 * asking for first name and phone number. After sending, the window says thanks.
 */

export function RideSignup({ event, id, when }: { event: CalEvent; id: string; when: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<SignupState, FormData>(signUpForRide, {});

  // a tap on the dark backdrop closes the window
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const onClick = (e: MouseEvent) => {
      if (e.target === d) d.close();
    };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="btn-hand bg-[var(--accent)] px-5 py-2 text-black">
        Sign up
      </button>

      <dialog
        ref={ref}
        aria-labelledby={`signup-${id}`}
        className="m-auto w-[min(92vw,26rem)] rounded-3xl bg-white p-0 text-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-6">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Zue mache"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-2xl leading-none text-foreground/60 hover:bg-neutral-100"
          >
            ×
          </button>

          {state.ok ? (
            <div className="py-4 text-center">
              <p className="font-salted -rotate-2 text-3xl text-[var(--accent)]">merci{state.name ? `, ${state.name}` : ""}!</p>
              <p className="mt-3 text-lg font-medium">Du bisch aagmäldet für {event.title}.</p>
              <p className="mt-1 text-foreground/60">{when}</p>
              <button type="button" onClick={() => ref.current?.close()} className="btn-hand mt-6 border-2 border-foreground px-6 py-1.5">
                Super
              </button>
            </div>
          ) : (
            <form action={action} className="flex flex-col gap-4">
              <div>
                <p className="font-salted -rotate-2 text-xl text-[var(--accent)]">chunsch mit?</p>
                <h3 id={`signup-${id}`} className="mt-1 pr-8 text-2xl font-black uppercase leading-tight tracking-tight">
                  {event.title}
                </h3>
                <p className="mt-1 text-sm text-foreground/60">{when}</p>
              </div>

              <input type="hidden" name="event" value={id} />
              {/* honeypot, hidden from people */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Vorname
                <input
                  name="first_name"
                  defaultValue={state.name}
                  required
                  maxLength={60}
                  autoComplete="given-name"
                  className="rounded-xl border border-foreground/20 px-4 py-3 text-base font-normal outline-none focus:border-foreground"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold">
                Telefonnummer
                <input
                  name="phone"
                  defaultValue={state.phone}
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="079 123 45 67"
                  className="rounded-xl border border-foreground/20 px-4 py-3 text-base font-normal outline-none focus:border-foreground"
                />
              </label>
              <p className="text-xs text-foreground/50">Mir bruuched d Nummer nur, zum dich bi Änderige vom Ride z erreiche.</p>

              {state.error && (
                <p role="alert" className="text-sm font-semibold text-red-600">
                  {state.error}
                </p>
              )}

              <button type="submit" disabled={pending} className="btn-hand btn-hand-lg mt-1 bg-[var(--accent)] px-6 py-2.5 text-black disabled:opacity-50">
                {pending ? "…" : "Aamälde"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
