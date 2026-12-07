import { getUpcomingRides } from "@/lib/community";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const NEXT_RIDE_FALLBACK = "a date coming soon";

/** Date of the next group ride, for the "become a friend" text. */
export async function NextRideDate() {
  if (!isSupabaseConfigured()) return <>{NEXT_RIDE_FALLBACK}</>;
  const [next] = await getUpcomingRides().catch(() => []);
  if (!next) return <>{NEXT_RIDE_FALLBACK}</>;
  const when = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Zurich",
  }).format(new Date(next.starts_at));
  return <>{when}</>;
}
