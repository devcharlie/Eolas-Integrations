# Consultation booking setup

The live site (Cloudflare Worker `eolas-integrations`) already contains the booking code.
It needs three things to work end to end.

## 1. Database table (applied 2026-12-02)

The `bookings` table now exists in the D1 database `eolas-bookings`. To recreate it,
apply `migrations/0001_create_bookings.sql`, either:

- Cloudflare dashboard → Storage & Databases → D1 → `eolas-bookings` → Console → paste the SQL → Execute, or
- `npx wrangler d1 execute eolas-bookings --remote --file=migrations/0001_create_bookings.sql`

The Worker must have this database bound with the variable name **`DB`**
(Workers & Pages → `eolas-integrations` → Settings → Bindings).

## 2. Email (Resend)

Emails are sent through https://resend.com. In Workers & Pages → `eolas-integrations` →
Settings → Variables and Secrets, set:

| Name | Type | Value |
|---|---|---|
| `RESEND_API_KEY` | Secret | API key from Resend |
| `BOOKING_FROM_EMAIL` | Text | e.g. `Eolas Integrations <bookings@eolasintegrations.com>` (domain must be verified in Resend) |
| `BOOKING_NOTIFICATION_EMAIL` | Text | the inbox that should receive new booking requests |
| `BOOKING_ADMIN_TOKEN` | Secret | long random string; used to approve/decline at `/manage` |
| `SITE_URL` | Text (optional) | `https://eolasintegrations.com` |
| `BUSINESS_TIME_ZONE` | Text (optional) | `America/Vancouver` |

In Resend, add and verify the domain `eolasintegrations.com` (it gives you DNS records to add
in Cloudflare DNS). Until it is verified, Resend refuses to send from that address.

## 3. Calendar and hours

See `site-changes/README.md` for the month calendar, consultation hours, live
availability and the scroll fix.

## 4. What happens on a booking

1. Visitor submits `/consultation` → row saved with status `pending`.
2. You get a "New consultation request" email at `BOOKING_NOTIFICATION_EMAIL`;
   the visitor gets a "We received your request" email.
3. Approve/decline at `/manage` with the admin token → visitor gets a confirmation
   (with a calendar invite) or a decline email.
