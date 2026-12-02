import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { sendDecisionEmail } from "@/lib/email";
import type { Booking } from "@/lib/types";

export const runtime = "nodejs";

function authorised(request: NextRequest, token: string) {
  return Boolean(token) && request.headers.get("authorization") === `Bearer ${token}`;
}

export async function GET(request: NextRequest) {
  const env = await getEnv();
  if (!authorised(request, env.BOOKING_ADMIN_TOKEN)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const result = await env.DB.prepare("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 100").all<Booking>();
  return NextResponse.json({ bookings: result.results || [] });
}

export async function PATCH(request: NextRequest) {
  const env = await getEnv();
  if (!authorised(request, env.BOOKING_ADMIN_TOKEN)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const body = await request.json() as { id?: string; decision?: string };
  if (!body.id || !["approved", "declined"].includes(body.decision || "")) {
    return NextResponse.json({ error: "Provide an id and an approved/declined decision." }, { status: 400 });
  }

  const booking = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(body.id).first<Booking>();
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status !== "pending") return NextResponse.json({ error: "This request has already been reviewed." }, { status: 409 });

  const decision = body.decision as "approved" | "declined";
  const now = new Date().toISOString();

  if (decision === "approved") {
    const start = new Date(booking.requested_start);
    const end = new Date(start.getTime() + booking.duration_minutes * 60_000);
    const overlap = await env.DB.prepare(`
      SELECT id FROM bookings
      WHERE status = 'approved'
      AND julianday(requested_start) < julianday(?)
      AND julianday(requested_start) + duration_minutes / 1440.0 > julianday(?)
      LIMIT 1
    `).bind(end.toISOString(), start.toISOString()).first();
    if (overlap) return NextResponse.json({ error: "This time overlaps an already approved consultation." }, { status: 409 });
  }

  await env.DB.prepare("UPDATE bookings SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'")
    .bind(decision, now, booking.id).run();

  const updated: Booking = { ...booking, status: decision, updated_at: now };

  try {
    await sendDecisionEmail(env, updated, decision === "approved");
  } catch (error) {
    console.error("Decision email failed", error);
    // This endpoint is owner-only, so surfacing the provider's reason here is what makes a
    // delivery failure diagnosable without digging through Worker logs.
    const detail = error instanceof Error ? error.message : String(error);
    return NextResponse.json({
      ok: true,
      status: decision,
      warning: "The decision was saved but the notification email failed to send.",
      emailError: detail.slice(0, 500)
    });
  }

  return NextResponse.json({ ok: true, status: decision });
}
