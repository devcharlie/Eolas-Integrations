import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/cloudflare";
import { acknowledgeClient, notifyOwner } from "@/lib/email";
import type { Booking } from "@/lib/types";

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
    const requestedStart = String(body.requestedStart || "");

    if (!name || !emailPattern.test(email) || !requestedStart) {
      return NextResponse.json({ error: "Please provide your name, a valid email and a requested time." }, { status: 400 });
    }

    const start = new Date(requestedStart);
    if (Number.isNaN(start.getTime()) || start.getTime() < Date.now() + 60 * 60 * 1000) {
      return NextResponse.json({ error: "Please choose a future time at least one hour from now." }, { status: 400 });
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
