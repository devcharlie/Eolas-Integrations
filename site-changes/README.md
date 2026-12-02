# Site changes: scroll fix, month calendar, live availability

These files belong in the Next.js project that deploys the `eolas-integrations` Worker
(the website source is not in this repo). Paths below are relative to that project's root.

## New / replaced files (copy as-is)

| File | What it is |
|---|---|
| `src/lib/availability.ts` | **New.** Consultation hours and Vancouver time helpers, shared by the form and the API. |
| `src/app/api/availability/route.ts` | **New.** `GET /api/availability` returns the slots that are already requested or approved (no personal details). |
| `src/components/booking-form.tsx` | **Replaces** the current form: month calendar, live availability, hours below. |
| `src/components/booking-calendar.css` | **New.** Calendar styles (imported by the form). |

### Consultation hours (Vancouver time, 30-minute slots)

| Day | Hours |
|---|---|
| Mon, Fri, Sat | 7:00 am – 8:00 pm (last slot 7:30 pm) |
| Tue, Wed, Thu | 7:00 – 9:00 am and 4:00 – 8:00 pm |
| Sun | closed |

Bookable from 1 hour from now up to 90 days ahead. Change `WEEKLY_HOURS`,
`BOOKING_HORIZON_DAYS` or `MIN_NOTICE_MINUTES` in `src/lib/availability.ts`.

## Small edits to existing files

### 1. Scroll-to-bottom bug: `src/app/layout.tsx`

The site sets `html { scroll-behavior: smooth }`. On every page change Next.js scrolls
the new page into place, and with smooth scrolling on, that animation ends at the
footer. Next.js has a switch for this. Add it to the `<html>` tag:

```tsx
<html lang="en" data-scroll-behavior="smooth">
```

(Tested on the live site: clicking "Book a consultation" lands at the top instead of the bottom.)

### 2. `src/app/api/bookings/route.ts`: enforce the hours and block double-booking

Add the import:

```ts
import { SLOT_MINUTES, businessTimeToUtc, isBookableStart } from "@/lib/availability";
```

Replace the current `requestedStart` parsing and the "at least one hour from now" check with:

```ts
const requestedDate = String(body.requestedDate || "");
const requestedTime = String(body.requestedTime || "");
const start =
  /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && /^\d{2}:\d{2}$/.test(requestedTime)
    ? businessTimeToUtc(requestedDate, requestedTime) // server-side conversion: authoritative
    : new Date(String(body.requestedStart || ""));

if (!name || !EMAIL_RE.test(email) || Number.isNaN(start.getTime())) {
  return NextResponse.json({ error: "Please provide your name, a valid email and a requested time." }, { status: 400 });
}
if (!isBookableStart(start)) {
  return NextResponse.json({ error: "Please choose one of the available times shown on the calendar." }, { status: 400 });
}
const clash = await env.DB.prepare(
  `SELECT id FROM bookings
   WHERE status IN ('pending', 'approved')
   AND julianday(requested_start) < julianday(?)
   AND julianday(requested_start) + duration_minutes / 1440.0 > julianday(?)
   LIMIT 1`,
)
  .bind(new Date(start.getTime() + SLOT_MINUTES * 60_000).toISOString(), start.toISOString())
  .first();
if (clash) {
  return NextResponse.json({ error: "Sorry, that time was just requested. Please choose another." }, { status: 409 });
}
```

…then use `start.toISOString()` wherever the route currently stores the requested time.
(Use your route's own variable names for `body`, `name`, `email`, `env`.)

The form sends the Vancouver date and time, and the server converts them. This matters
because B.C. moved to permanent daylight time in November 2026. A visitor's browser with
older time-zone data would otherwise be an hour off.

### 3. `src/app/api/admin/bookings/route.ts`: fix the overlap check on approve

The current query compares `datetime(...)` (`2026-12-03 15:30:00`) with an ISO string
(`2026-12-03T15:10:00.000Z`) as text, so overlaps on the same day are never detected
(confirmed against the live D1). Replace those two lines with:

```sql
AND julianday(requested_start) < julianday(?)
AND julianday(requested_start) + duration_minutes / 1440.0 > julianday(?)
```

## Optional: approved consultations in your own calendar

The site already serves an iCalendar feed of approved bookings at
`/api/calendar/<token>`. To turn it on, add a Worker secret `ICS_FEED_TOKEN` (a long random
string), then subscribe in Google Calendar (Other calendars → From URL) or Outlook
(Add calendar → Subscribe from web) to:

```
https://eolasintegrations.com/api/calendar/<your ICS_FEED_TOKEN>
```

## Deploy

```bash
npm run build && npx opennextjs-cloudflare build && npx opennextjs-cloudflare deploy
```

(or whatever deploy script the project already uses).
