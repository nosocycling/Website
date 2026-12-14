import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteJoinForm, JoinForm } from "@/components/community/auth-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Beitreten" };

/** /join: with a ride code from a group ride, or with a member's personal invite link (/join?von=<id>). */
export default function JoinPage({ searchParams }: PageProps<"/join">) {
  return (
    <PageShell kicker="Vo Fründe für Fründe" title="Join the ride">
      {isSupabaseConfigured() ? (
        <Suspense>
          <Join searchParams={searchParams} />
        </Suspense>
      ) : (
        <NotConfigured />
      )}
    </PageShell>
  );
}

async function Join({ searchParams }: Pick<PageProps<"/join">, "searchParams">) {
  const { von } = await searchParams;
  if (typeof von === "string" && /^[0-9a-f-]{36}$/i.test(von)) {
    const { data: host } = await createAdminClient().from("members").select("display_name, email").eq("id", von).maybeSingle();
    if (host) {
      const name = host.display_name || String(host.email).split("@")[0];
      return <InviteJoinForm von={von} host={name} />;
    }
  }
  return (
    <>
      <p className="opacity-70">
        Nach jedem Group Ride bekommst du von uns einen Zugangscode. Damit wirst du Teil der Community und kannst
        bestellen, sobald ein Bestellfenster offen ist. Kein Code? Lass dich von einem Mitglied einladen.
      </p>
      <JoinForm />
    </>
  );
}
