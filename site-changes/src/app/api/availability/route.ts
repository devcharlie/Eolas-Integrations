import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import {
  BUSINESS_TIME_ZONE,
  addDays,
  businessTimeToUtc,
  lastBookableDate,
  toBusinessParts,
  type WallSlot,
} from "@/lib/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/availability
 *
 * Everything is returned in Vancouver wall-clock time, so the browser never has
 * to do time-zone maths:
 *   now      – current Vancouver date and time
 *   lastDate – last date that can be requested
 *   taken    – slots that already hold a pending or approved request
 * No personal details are returned.
 */
export async function GET() {
  const current = new Date();
  const now = toBusinessParts(current);
  const lastDate = lastBookableDate(current);

  const rangeStart = businessTimeToUtc(now.date, "00:00").toISOString();
  const rangeEnd = businessTimeToUtc(addDays(lastDate, 1), "00:00").toISOString();

  try {
    const { env } = await getCloudflareContext({ async: true });
    const rows = await env.DB.prepare(
      `SELECT requested_start, duration_minutes FROM bookings
       WHERE status IN ('pending', 'approved')
       AND julianday(requested_start) < julianday(?)
       AND julianday(requested_start) + duration_minutes / 1440.0 > julianday(?)`,
    )
      .bind(rangeEnd, rangeStart)
      .all();
    const results = (rows.results ?? []) as { requested_start: string; duration_minutes: number }[];

    const taken: WallSlot[] = results.map((r) => ({
      ...toBusinessParts(new Date(r.requested_start)),
      minutes: Number(r.duration_minutes) || 30,
    }));

    return NextResponse.json(
      { timeZone: BUSINESS_TIME_ZONE, now, lastDate, taken },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Availability lookup failed", error);
    return NextResponse.json({ error: "Availability is unavailable right now." }, { status: 500 });
  }
}
