# Eolas Integrations

Consultancy website for **Eolas Integrations** (Vancouver, BC). Next.js + React + TypeScript,
deployed to Cloudflare Workers with **OpenNext**, backed by Cloudflare D1 for consultation
bookings.

Live: <https://eolasintegrations.com>

Design, positioning and workflow decisions live in [`docs/PROJECT-BRIEF.md`](docs/PROJECT-BRIEF.md).
Read it before changing copy or layout.

## What's here

- Atlantic Precision visual identity: midnight navy, warm stone, restrained teal.
- Pages: Home, Services, Industries, About, Insights, Consultation, plus a private `/manage`.
- Scroll reveal animations via `IntersectionObserver`, with `prefers-reduced-motion` support.
- Abstract interconnected-systems hero artwork in CSS/SVG — no video, no image payload.
- Straight Ogham-inspired marks as decorative linework. Visual motif, not Irish-language text.
- Consultation request form with Pacific-time date/time selection (DST-aware offset).
- Requests stored `pending` in D1; approval-gated confirmation.
- Private owner dashboard at `/manage`, token-gated, `noindex`.
- SEO metadata, Open Graph, `robots.txt`, `sitemap.xml`, `ProfessionalService` JSON-LD.

## Booking behaviour

A visitor submitting the form does **not** create a confirmed meeting.

1. Request is stored as `pending`.
2. Owner gets a notification email; visitor gets a *pending* acknowledgement.
3. Owner approves or declines at `/manage` (or via the admin API).
4. **Only approval** sends a confirmation with an `.ics` attachment.

Approval rejects times overlapping an already-approved consultation.

Email delivery failures are logged but never discard a stored request.

## Current deployment state

| Item | State |
|---|---|
| Worker `eolas-integrations` | Deployed |
| `eolasintegrations.com` | Live (custom domain) |
| `www.eolasintegrations.com` | Route attached; needs a DNS record (see below) |
| D1 `eolas-bookings` | Created, migration `0001` applied (id `7df0e48c-1879-4bb7-b5fc-ce2de82656d4`) |
| `SITE_URL`, `BUSINESS_TIME_ZONE` | Set in `wrangler.toml` |
| Secrets | **Not set yet** — booking email and `/manage` are inactive until they are |

Until `BOOKING_ADMIN_TOKEN` is set, the admin API returns 401 and `/manage` cannot be opened.
That is the safe default, not a bug. Until `RESEND_API_KEY` is set, requests still save but no
email is sent.

## Setting the secrets

```bash
npx wrangler secret put RESEND_API_KEY
```

```bash
npx wrangler secret put BOOKING_NOTIFICATION_EMAIL
```

```bash
npx wrangler secret put BOOKING_FROM_EMAIL
```

```bash
npx wrangler secret put BOOKING_ADMIN_TOKEN
```

```bash
npx wrangler secret put ICS_FEED_TOKEN
```

Generate the two tokens separately, with different values:

```bash
openssl rand -hex 32
```

### Rotating the two tokens

Both scripts generate fresh 64-character hex values, set them on the Worker and mirror them
into `.dev.vars`, preserving any other keys already there.

On Windows (PowerShell):

```bash
pwsh -File scripts/rotate-tokens.ps1
```

Add `-IncludeResendKey` to be prompted for the Resend API key and set it in the same request:

```bash
pwsh -File scripts/rotate-tokens.ps1 -IncludeResendKey
```

On macOS, Linux or Git Bash:

```bash
bash scripts/rotate-tokens.sh
```

The PowerShell version sends secrets through `wrangler secret bulk` with a temporary JSON
file, deleted in a `finally` block, rather than piping through stdin: a PowerShell pipeline
appends a newline that would otherwise become part of the stored secret.

It prints the new calendar feed URL at the end. Rotating invalidates the old tokens, so an
existing Google Calendar subscription has to be re-added with the new URL.

Use hex rather than an arbitrary passphrase. The ICS token is used inside a URL path, so
characters outside `A-Za-z0-9._~-` break the feed URL, and shell metacharacters break any
script that sources `.dev.vars`.

- `BOOKING_NOTIFICATION_EMAIL` — the inbox that receives requests.
- `BOOKING_FROM_EMAIL` — e.g. `Eolas Integrations <bookings@eolasintegrations.com>`; the domain
  must be verified in Resend first.

## Local development

```bash
npm install
```

Copy `.env.example` to `.dev.vars` and fill it in (gitignored, never commit it), then:

```bash
npx wrangler d1 migrations apply eolas-bookings --local
```

```bash
npm run dev
```

Open <http://localhost:3000>.

## Deploy

```bash
npm run deploy
```

That runs `opennextjs-cloudflare build && opennextjs-cloudflare deploy`. Regenerate binding
types after editing `wrangler.toml`:

```bash
npm run cf-typegen
```

## Approving requests without the dashboard

```bash
curl https://eolasintegrations.com/api/admin/bookings -H "Authorization: Bearer $BOOKING_ADMIN_TOKEN"
```

```bash
curl -X PATCH https://eolasintegrations.com/api/admin/bookings -H "Authorization: Bearer $BOOKING_ADMIN_TOKEN" -H "Content-Type: application/json" -d '{"id":"BOOKING_UUID","decision":"approved"}'
```

Use `"declined"` to decline.

## Google Calendar subscription

After setting `ICS_FEED_TOKEN`, add this in Google Calendar under
*Other calendars → From URL*:

`https://eolasintegrations.com/api/calendar/<ICS_FEED_TOKEN>`

Read-only, approved consultations only. The token is a secret — keep it out of frontend code.
Google controls the refresh interval; this is not an instant two-way sync. No Gmail or Google
OAuth is connected by this code.

## Availability windows

Weekdays, 09:00–11:30 and 13:00–15:30 Pacific, in 30-minute slots. These are **requestable
windows, not live calendar availability**. A real availability engine reading a private
calendar is a later iteration.

## Adding the www DNS record

The Worker route for `www` is attached, but the hostname needs a DNS record in the Cloudflare
dashboard for `eolasintegrations.com`:

- Type `CNAME`, name `www`, target `eolasintegrations.com`, **Proxied** (orange cloud).

The OAuth token used for deployment has read-only zone scope, so wrangler could not create it.

## Known advisories

`npm audit` reports high-severity findings in `glob` (CLI command injection) reached through
the OpenNext build tooling. They are build-time dependencies, not part of the deployed Worker
runtime. `npm audit fix --force` would downgrade OpenNext, so they are left in place.

## Before public launch

See the checklist at the end of [`docs/PROJECT-BRIEF.md`](docs/PROJECT-BRIEF.md).

## Brand notes

*Eolas* is Irish for knowledge/information. The Ogham-inspired decoration uses a straight stem
with straight perpendicular strokes. It is deliberately subtle and is not presented as a
literal translation or a historically accurate inscription.
