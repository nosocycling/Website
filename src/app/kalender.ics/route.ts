import type { NextRequest } from "next/server";
import { EVENTS } from "@/components/calendar/events";
import { buildIcs, eventId } from "@/lib/ics";

/*
 * /kalender.ics            → all events, for subscribing (webcal://…/kalender.ics)
 * /kalender.ics?e=<id>     → one event, for "Zum Kalender hinzufügen"
 * Dates still come from the dummy list (components/calendar/events.ts).
 */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("e");
  const events = id ? EVENTS.filter((e) => eventId(e) === id) : EVENTS;
  if (id && !events.length) return new Response("Termin nicht gefunden", { status: 404 });

  const single = id ? events[0] : null;
  const body = buildIcs(events, request.nextUrl.origin, single ? `NOSO · ${single.title}` : "NOSO Cycling");
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `${single ? "attachment" : "inline"}; filename="${single ? `noso-${id}` : "noso-kalender"}.ics"`,
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
