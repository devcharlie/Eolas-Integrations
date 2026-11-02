import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { bookingIcs, ICS_CALENDAR_HEADER } from "@/lib/ical";
import type { Booking } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const env = await getEnv();
  const { token } = await context.params;

  if (!env.ICS_FEED_TOKEN || token !== env.ICS_FEED_TOKEN) {
    return new NextResponse("Not found", { status: 404 });
  }

  const result = await env.DB.prepare(
    "SELECT * FROM bookings WHERE status = 'approved' ORDER BY requested_start ASC"
  ).all<Booking>();

  const wrappers = new Set([...ICS_CALENDAR_HEADER, "END:VCALENDAR"]);
  const events = (result.results || []).map((booking) =>
    bookingIcs(booking, env.SITE_URL || "https://eolasintegrations.com")
      .split("\r\n")
      .filter((line) => !wrappers.has(line))
      .join("\r\n")
  );

  const calendar = [...ICS_CALENDAR_HEADER, ...events, "END:VCALENDAR"].join("\r\n");

  return new NextResponse(calendar, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="eolas-consultations.ics"',
      "Cache-Control": "private, no-store"
    }
  });
}
