import type { Booking } from "@/lib/types";

const SITE_HOST = "eolasintegrations.com";

// RFC 5545 text escaping: backslash, newline, comma and semicolon are special inside values.
function icsEscape(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toIcsDate(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function bookingIcs(booking: Booking, siteUrl: string) {
  const start = new Date(booking.requested_start);
  const end = new Date(start.getTime() + booking.duration_minutes * 60_000);
  const now = toIcsDate(new Date().toISOString());

  // Real newlines here; icsEscape turns them into the literal \n an ICS value needs.
  const description = [
    "Eolas Integrations consultation",
    booking.company ? `Company: ${booking.company}` : "",
    booking.industry ? `Industry: ${booking.industry}` : "",
    booking.message ? `Notes: ${booking.message}` : "",
    `Details: ${siteUrl}/consultation`
  ].filter(Boolean).join("\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Eolas Integrations//Consultations//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.id}@${SITE_HOST}`,
    `DTSTAMP:${now}`,
    `DTSTART:${toIcsDate(start.toISOString())}`,
    `DTEND:${toIcsDate(end.toISOString())}`,
    `SUMMARY:${icsEscape("Eolas Integrations — Discovery consultation")}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `ORGANIZER;CN=Eolas Integrations:mailto:noreply@${SITE_HOST}`,
    `ATTENDEE;RSVP=FALSE:mailto:${icsEscape(booking.email)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

export const ICS_CALENDAR_HEADER = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//Eolas Integrations//Consultations//EN",
  "CALSCALE:GREGORIAN",
  "METHOD:PUBLISH"
];
