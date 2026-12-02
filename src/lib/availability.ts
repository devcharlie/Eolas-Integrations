/**
 * Consultation availability rules, shared by the booking form (client) and the
 * API routes (server) so both always agree.
 *
 * All rules are in Vancouver wall-clock time (America/Vancouver), including
 * daylight-saving changes.
 */

export const BUSINESS_TIME_ZONE = "America/Vancouver";
export const SLOT_MINUTES = 30;
/** How far ahead people can request a time. */
export const BOOKING_HORIZON_DAYS = 90;
/** Minimum notice before a requested time. */
export const MIN_NOTICE_MINUTES = 60;

const h = (hours: number) => hours * 60;

/**
 * Open windows per weekday (0 = Sunday … 6 = Saturday), as [start, end) in
 * minutes after midnight. A 30-minute slot is offered when it fits inside a window.
 */
export const WEEKLY_HOURS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  0: [], // Sunday: closed
  1: [[h(7), h(20)]], // Monday: 7am–8pm
  2: [[h(7), h(9)], [h(16), h(20)]], // Tuesday: 7–9am, 4–8pm
  3: [[h(7), h(9)], [h(16), h(20)]], // Wednesday: 7–9am, 4–8pm
  4: [[h(7), h(9)], [h(16), h(20)]], // Thursday: 7–9am, 4–8pm
  5: [[h(7), h(20)]], // Friday: 7am–8pm
  6: [[h(7), h(20)]], // Saturday: 7am–8pm
};

/** "YYYY-MM-DD" */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

function parseDateKey(key: DateKey): [number, number, number] {
  const [y, m, d] = key.split("-").map(Number);
  return [y, m, d];
}

export function makeDateKey(year: number, month1: number, day: number): DateKey {
  return `${year}-${pad(month1)}-${pad(day)}`;
}

/** Day of week for a calendar date (independent of any time zone). */
export function weekdayOf(key: DateKey): number {
  const [y, m, d] = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = parseDateKey(key);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return makeDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** "HH:MM" start times offered on a date, before removing past or taken slots. */
export function slotTimesFor(key: DateKey): string[] {
  const out: string[] = [];
  for (const [start, end] of WEEKLY_HOURS[weekdayOf(key)] ?? []) {
    for (let m = start; m + SLOT_MINUTES <= end; m += SLOT_MINUTES) {
      out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    }
  }
  return out;
}

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Vancouver wall-clock date and time for an instant. */
export function toBusinessParts(instant: Date): { date: DateKey; time: string } {
  const p: Record<string, string> = {};
  for (const { type, value } of partsFormatter.formatToParts(instant)) p[type] = value;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Today's date in Vancouver. */
export function businessToday(now: Date = new Date()): DateKey {
  return toBusinessParts(now).date;
}

function offsetMs(instant: Date): number {
  const { date, time } = toBusinessParts(instant);
  const [y, m, d] = parseDateKey(date);
  const [hh, mm] = time.split(":").map(Number);
  const wallAsUtc = Date.UTC(y, m - 1, d, hh, mm);
  return wallAsUtc - Math.floor(instant.getTime() / 60000) * 60000;
}

/** Converts a Vancouver wall-clock date + "HH:MM" to the real instant (DST-safe). */
export function businessTimeToUtc(key: DateKey, time: string): Date {
  const [y, m, d] = parseDateKey(key);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let result = guess - offsetMs(new Date(guess));
  const second = guess - offsetMs(new Date(result));
  if (second !== result) result = second;
  return new Date(result);
}

/** Last date that can be requested. */
export function lastBookableDate(now: Date = new Date()): DateKey {
  return addDays(businessToday(now), BOOKING_HORIZON_DAYS);
}

/**
 * True when `start` is a slot inside the weekly hours, at least MIN_NOTICE_MINUTES
 * away and within the booking horizon. Does not check other bookings.
 */
export function isBookableStart(start: Date, now: Date = new Date()): boolean {
  if (Number.isNaN(start.getTime())) return false;
  if (start.getTime() < now.getTime() + MIN_NOTICE_MINUTES * 60_000) return false;
  const { date, time } = toBusinessParts(start);
  if (date > lastBookableDate(now)) return false;
  if (!slotTimesFor(date).includes(time)) return false;
  // Rejects odd seconds/ms and round-trips through DST edges.
  return businessTimeToUtc(date, time).getTime() === start.getTime();
}

/** Minutes after midnight for "HH:MM". */
export function minutesOf(time: string): number {
  const [hh, mm] = time.split(":").map(Number);
  return hh * 60 + mm;
}

/**
 * A moment in Vancouver wall-clock terms. The calendar works only with these, so
 * it never depends on the visitor's browser having current time-zone rules
 * (e.g. B.C.'s move to permanent daylight time in November 2026).
 */
export type WallSlot = { date: DateKey; time: string; minutes: number };

/** "7:00 AM" style label for an "HH:MM" slot. */
export function formatSlotLabel(time: string): string {
  const [hh, mm] = time.split(":").map(Number);
  const suffix = hh >= 12 ? "PM" : "AM";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${pad(mm)} ${suffix}`;
}
