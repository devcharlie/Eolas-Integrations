import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { acknowledgeClient, notifyOwner } from "@/lib/email";
import type { Booking } from "@/lib/types";
import { SLOT_MINUTES, businessTimeToUtc, isBookableStart } from "@/lib/availability";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const env = await getEnv();
    const body = await request.json() as Record<string, unknown>;

    // Honeypot field: bots often fill hidden inputs.
    if (body.website) return NextResponse.json({ ok: true });

    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
    const company = String(body.company || "").trim().slice(0, 160);
    const industry = String(body.industry || "").trim().slice(0, 100);
    const message = String(body.message || "").trim().slice(0, 3000);
    const requestedDate = String(body.requestedDate || "");
    const requestedTime = String(body.requestedTime || "");
    // Server-side conversion of the Vancouver date and time is authoritative.
    const start =
      /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && /^\d{2}:\d{2}$/.test(requestedTime)
        ? businessTimeToUtc(requestedDate, requestedTime)
        : new Date(String(body.requestedStart || ""));

    if (!name || !emailPattern.test(email) || Number.isNaN(start.getTime())) {
      return NextResponse.json({ error: "Please provide your name, a valid email and a requested time." }, { status: 400 });
    }
    if (!isBookableStart(start)) {
      return NextResponse.json({ error: "Please choose one of the available times shown on the calendar." }, { status: 400 });
    }

    const clash = await env.DB.prepare(`
      SELECT id FROM bookings
      WHERE status IN ('pending', 'approved')
      AND julianday(requested_start) < julianday(?)
      AND julianday(requested_start) + duration_minutes / 1440.0 > julianday(?)
      LIMIT 1
    `).bind(new Date(start.getTime() + SLOT_MINUTES * 60_000).toISOString(), start.toISOString()).first();
    if (clash) {
      return NextResponse.json({ error: "Sorry, that time was just requested. Please choose another." }, { status: 409 });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await env.DB.prepare(`
      INSERT INTO bookings
      (id, name, email, company, industry, message, requested_start, duration_minutes, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 30, 'pending', ?, ?)
    `).bind(id, name, email, company || null, industry || null, message || null, start.toISOString(), now, now).run();

    const booking: Booking = {
      id, name, email, company: company || null, industry: industry || null, message: message || null,
      requested_start: start.toISOString(), duration_minutes: 30, status: "pending", created_at: now, updated_at: now
    };

    // The request is already persisted. Email delivery must not lose it, so failures are
    // logged for monitoring rather than returned as an error to the visitor.
    const delivery = await Promise.allSettled([notifyOwner(env, booking), acknowledgeClient(env, booking)]);
    for (const result of delivery) {
      if (result.status === "rejected") console.error("Booking email delivery failed", result.reason);
    }

    return NextResponse.json({ ok: true, status: "pending", message: "Your request has been received. It is not confirmed until Eolas approves it." });
  } catch (error) {
    console.error("Booking submission failed", error);
    return NextResponse.json({ error: "We couldn't complete the request. Please email us directly." }, { status: 500 });
  }
}
