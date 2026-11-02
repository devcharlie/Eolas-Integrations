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
| `BOOKING_ADMIN_TOKEN`, `ICS_FEED_TOKEN` | Set. `/manage`, the admin API and the calendar feed all verified working |
| `RESEND_API_KEY` | Set but **rejected by Resend** (HTTP 400, "API key is invalid") |
| Email delivery | **Deferred.** Email and calendar integration are being connected later |

### What this means while email is off

A consultation request is still captured in full: it is written to D1 as `pending` and appears
in `/manage` for approval. Nothing is lost.

What does not happen is any email. The visitor gets no acknowledgement, and approving a
request sends no confirmation and no `.ics` attachment. The approve response reports the
provider's reason in its `emailError` field.

Note that `/consultation` tells visitors they will be emailed, and the approval flow is built
around that promise. Before the site is promoted anywhere, either finish the Resend setup or
soften that copy, otherwise a real enquiry gets silence.

Check `/manage` directly for incoming requests until email is connected.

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

### Setting the secrets with the script

`scripts/rotate-tokens.ps1` handles all five secrets in one request and mirrors them into
`.dev.vars`:

```bash
pwsh -File scripts/rotate-tokens.ps1
```

It generates `BOOKING_ADMIN_TOKEN` and `ICS_FEED_TOKEN` as 64-character hex, and prompts for
the three that cannot be generated because they identify a real account and real mailboxes:
`RESEND_API_KEY`, `BOOKING_NOTIFICATION_EMAIL` and `BOOKING_FROM_EMAIL`. Existing values from
`.dev.vars` are offered as defaults, so pressing Enter keeps them.

The Resend key is checked against the Resend API first. If Resend rejects it the script stops
having written nothing, rather than storing a key that would fail silently at the moment a
real client books a consultation. A valid key also prints each sending domain and whether it
is verified.

Useful variants:

```bash
pwsh -File scripts/rotate-tokens.ps1 -KeepTokens
```

Fixes only the Resend details, leaving an existing Google Calendar subscription working.

```bash
pwsh -File scripts/rotate-tokens.ps1 -TokensOnly
```

Rotates just the two generated tokens.

Add `-SkipResendCheck` to store a key without validating it. `SITE_URL` and
`BUSINESS_TIME_ZONE` are not secrets and are not touched; they live in `wrangler.toml`.

Rotating the tokens invalidates the old ones, so an existing calendar subscription has to be
re-added with the URL the script prints at the end.

A bash equivalent covering only the two tokens is at `scripts/rotate-tokens.sh`.

Use hex rather than an arbitrary passphrase for the generated tokens. The ICS token is used
inside a URL path, so characters outside `A-Za-z0-9._~-` break the feed URL, and shell
metacharacters break any script that sources `.dev.vars`.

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
