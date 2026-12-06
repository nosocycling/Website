import type { Metadata } from "next";
import { JoinForm } from "@/components/community/auth-forms";
import { NotConfigured, PageShell } from "@/components/community/ui";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Beitreten" };

export default function JoinPage() {
  return (
    <PageShell kicker="Warst du am Group Ride?" title="Join the ride">
      <p className="opacity-70">
        Nach jedem Group Ride bekommst du von uns einen Zugangscode. Damit wirst du Teil der Community und kannst
        bestellen, sobald ein Bestellfenster offen ist. Kein Code? Lass dich von einem Mitglied einladen.
      </p>
      {isSupabaseConfigured() ? <JoinForm /> : <NotConfigured />}
    </PageShell>
  );
}
