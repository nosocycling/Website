"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  joinWithAccessCode,
  joinWithInvite,
  requestLoginCode,
  verifyLoginCode,
  type AuthState,
} from "@/app/login/actions";
import { Button, ErrorText, Field } from "./ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(requestLoginCode, { step: "email", next });
  if (state.step === "code") return <CodeForm state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={state.next ?? ""} />
      <Field label="E-Mail" name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      <ErrorText>{state.error}</ErrorText>
      <Button pending={pending}>Code per Mail schicken</Button>
      <p className="text-sm opacity-60">
        Noch nicht dabei? <Link href="/join" className="underline">Mit Ride-Code beitreten</Link>
      </p>
    </form>
  );
}

export function JoinForm() {
  const [state, action, pending] = useActionState(joinWithAccessCode, { step: "email" });
  if (state.step === "code") return <CodeForm state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5">
      <Field label="Zugangscode vom Group Ride" name="code" autoComplete="off" placeholder="NOSO-RIDE-01" required className="uppercase tracking-widest" />
      <Field label="E-Mail" name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      <ErrorText>{state.error}</ErrorText>
      <Button pending={pending}>Beitreten</Button>
      <p className="text-sm opacity-60">
        Schon Mitglied? <Link href="/login" className="underline">Einloggen</Link>
      </p>
    </form>
  );
}

export function InviteJoinForm({ von, host }: { von: string; host: string }) {
  const [state, action, pending] = useActionState(joinWithInvite, { step: "email" });
  if (state.step === "code") return <CodeForm state={state} />;
  return (
    <form action={action} className="flex flex-col gap-5">
      <p>
        <strong>{host}</strong> hat dich eingeladen. Gib deine E-Mail ein, dann bist du dabei.
      </p>
      <input type="hidden" name="von" value={von} />
      <Field label="E-Mail" name="email" type="email" autoComplete="email" defaultValue={state.email} required />
      <ErrorText>{state.error}</ErrorText>
      <Button pending={pending}>Beitreten</Button>
      <p className="text-sm opacity-60">
        Schon Mitglied? <Link href="/login" className="underline">Einloggen</Link>
      </p>
    </form>
  );
}

function CodeForm({ state }: { state: AuthState }) {
  const [codeState, action, pending] = useActionState(verifyLoginCode, state);
  return (
    <form action={action} className="flex flex-col gap-5">
      <p>
        Wir haben dir eine Mail an <strong>{state.email}</strong> geschickt. Klick auf den Link darin (im selben
        Browser) oder gib den Code aus der Mail hier ein. Schau auch im Spam-Ordner.
      </p>
      <input type="hidden" name="email" value={state.email ?? ""} />
      <input type="hidden" name="next" value={state.next ?? ""} />
      <Field
        label="Code aus der E-Mail"
        name="token"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        className="text-2xl tracking-[0.5em]"
      />
      <ErrorText>{codeState.error}</ErrorText>
      <Button pending={pending}>Einloggen</Button>
    </form>
  );
}
