import type { Booking, Env } from "@/lib/types";
import { bookingIcs } from "@/lib/ical";

type MailEnv = Pick<Env, "RESEND_API_KEY" | "BOOKING_FROM_EMAIL" | "BOOKING_NOTIFICATION_EMAIL" | "SITE_URL" | "BUSINESS_TIME_ZONE">;

async function sendEmail(env: MailEnv, payload: Record<string, unknown>) {
  if (!env.RESEND_API_KEY || !env.BOOKING_FROM_EMAIL) {
    throw new Error("Email is not configured. Set RESEND_API_KEY and BOOKING_FROM_EMAIL.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: env.BOOKING_FROM_EMAIL, ...payload })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Email provider returned ${response.status}: ${detail}`);
  }
}

function formatStart(env: MailEnv, booking: Booking) {
  return new Date(booking.requested_start).toLocaleString("en-CA", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: env.BUSINESS_TIME_ZONE || "America/Vancouver"
  });
}

export async function notifyOwner(env: MailEnv, booking: Booking) {
  await sendEmail(env, {
    to: [env.BOOKING_NOTIFICATION_EMAIL],
    subject: `New consultation request — ${booking.name}`,
    text: [
      "A new Eolas Integrations consultation request is waiting for your review.",
      "",
      `Name: ${booking.name}`,
      `Email: ${booking.email}`,
      `Company: ${booking.company || "Not provided"}`,
      `Industry: ${booking.industry || "Not provided"}`,
      `Requested time: ${formatStart(env, booking)} (Pacific)`,
      "",
      `Message: ${booking.message || "Not provided"}`,
      "",
      `Review at ${env.SITE_URL || "https://eolasintegrations.com"}/manage`
    ].join("\n")
  });
}

export async function acknowledgeClient(env: MailEnv, booking: Booking) {
  await sendEmail(env, {
    to: [booking.email],
    subject: "We received your Eolas consultation request",
    text: `Hi ${booking.name},\n\nThanks for reaching out to Eolas Integrations. We have received your request for ${formatStart(env, booking)} (Pacific Time).\n\nThis is a request only, not a confirmed appointment. We will email you once the time has been reviewed and approved.\n\nRegards,\nEolas Integrations`
  });
}

export async function sendDecisionEmail(env: MailEnv, booking: Booking, approved: boolean) {
  const siteUrl = env.SITE_URL || "https://eolasintegrations.com";
  const start = formatStart(env, booking);

  const payload: Record<string, unknown> = {
    to: [booking.email],
    subject: approved ? "Your Eolas consultation is confirmed" : "Update on your Eolas consultation request",
    text: approved
      ? `Hi ${booking.name},\n\nYour Eolas Integrations consultation is confirmed for ${start} Pacific Time. A calendar invitation is attached. Please reply to this email if you need to make a change.\n\nRegards,\nEolas Integrations`
      : `Hi ${booking.name},\n\nThank you for your interest in Eolas Integrations. Unfortunately, we cannot accommodate the requested time (${start} Pacific Time). Please submit another request through ${siteUrl}/consultation.\n\nRegards,\nEolas Integrations`
  };

  if (approved) {
    const ics = bookingIcs(booking, siteUrl);
    payload.attachments = [{
      filename: "eolas-consultation.ics",
      content: btoa(unescape(encodeURIComponent(ics)))
    }];
  }

  await sendEmail(env, payload);
}
