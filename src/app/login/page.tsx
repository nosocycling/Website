import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/community/auth-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <PageShell kicker="Community" title="Login">
      <p className="opacity-70">
        Nur für Mitglieder. Gib deine E-Mail ein, wir schicken dir einen Code. Kein Passwort nötig.
      </p>
      {isSupabaseConfigured() ? (
        <Suspense>
          <LoginWithNext searchParams={searchParams} />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </PageShell>
  );
}

async function LoginWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  return (
    <>
      {error === "link" && (
        <p role="alert" className="border-l-4 border-red-500 pl-3 text-sm">
          Der Login-Link hat nicht funktioniert oder ist abgelaufen. Fordere einfach einen neuen an.
        </p>
      )}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}
