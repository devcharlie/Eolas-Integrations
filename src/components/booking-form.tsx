"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, CircleCheck, Clock3, LoaderCircle } from "lucide-react";
import {
  MIN_NOTICE_MINUTES,
  SLOT_MINUTES,
  addDays,
  businessTimeToUtc,
  formatSlotLabel,
  lastBookableDate,
  makeDateKey,
  minutesOf,
  slotTimesFor,
  toBusinessParts,
  weekdayOf,
  type DateKey,
  type WallSlot,
} from "@/lib/availability";
import "./booking-calendar.css";

type Status = "idle" | "sending" | "success" | "error";
/** Vancouver "now", normally supplied by the server so the browser's clock/time-zone data can't skew it. */
type Clock = { today: DateKey; nowMinutes: number; lastDate: DateKey };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMPTY_FORM = { name: "", email: "", company: "", industry: "", message: "", website: "" };

function monthLabel(year: number, month0: number) {
  return new Date(Date.UTC(year, month0, 1)).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function longDateLabel(key: DateKey) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-CA", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function slotGroup(time: string) {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}

function localClock(): Clock {
  const current = new Date();
  const { date, time } = toBusinessParts(current);
  return { today: date, nowMinutes: minutesOf(time), lastDate: lastBookableDate(current) };
}

export function BookingForm() {
  // Set on the client only, so server and client render the same markup.
  const [clock, setClock] = useState<Clock | null>(null);
  const [taken, setTaken] = useState<WallSlot[]>([]);
  const [availabilityState, setAvailabilityState] = useState<"loading" | "ready" | "error">("loading");
  const [view, setView] = useState<{ year: number; month0: number } | null>(null);
  const [date, setDate] = useState<DateKey | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const set = (key: keyof typeof EMPTY_FORM, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const loadAvailability = useCallback(async () => {
    setAvailabilityState("loading");
    try {
      const res = await fetch("/api/availability", { cache: "no-store" });
      const data = (await res.json()) as {
        error?: string;
        now: { date: string; time: string };
        lastDate: string;
        taken?: WallSlot[];
      };
      if (!res.ok) throw new Error(data.error);
      setClock({ today: data.now.date, nowMinutes: minutesOf(data.now.time), lastDate: data.lastDate });
      setTaken(data.taken ?? []);
      setAvailabilityState("ready");
    } catch {
      // Still show the regular hours; the server re-checks everything on submit.
      setClock((c) => c ?? localClock());
      setAvailabilityState("error");
    }
  }, []);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const today = clock?.today ?? null;
  const lastDate = clock?.lastDate ?? null;

  /** Open "HH:MM" slots for a date after removing past, too-soon and taken times. */
  const openSlots = useCallback(
    (key: DateKey): string[] => {
      if (!clock || key < clock.today || key > clock.lastDate) return [];
      const earliest = key === clock.today ? clock.nowMinutes + MIN_NOTICE_MINUTES : -1;
      const dayTaken = taken.filter((b) => b.date === key);
      return slotTimesFor(key).filter((t) => {
        const start = minutesOf(t);
        if (start < earliest) return false;
        const end = start + SLOT_MINUTES;
        return !dayTaken.some((b) => minutesOf(b.time) < end && minutesOf(b.time) + b.minutes > start);
      });
    },
    [clock, taken],
  );

  // Jump to the first date with an open slot once availability has loaded.
  useEffect(() => {
    if (date || !clock || availabilityState === "loading") return;
    for (let key = clock.today; key <= clock.lastDate; key = addDays(key, 1)) {
      if (openSlots(key).length) {
        setDate(key);
        const [y, m] = key.split("-").map(Number);
        setView({ year: y, month0: m - 1 });
        return;
      }
    }
    const [y, m] = clock.today.split("-").map(Number);
    setView({ year: y, month0: m - 1 });
  }, [date, clock, availabilityState, openSlots]);

  const slots = useMemo(() => (date ? openSlots(date) : []), [date, openSlots]);

  // Drop the chosen time if it is no longer open (e.g. after availability refresh).
  useEffect(() => {
    if (time && !slots.includes(time)) setTime(null);
  }, [slots, time]);

  const grid = useMemo(() => {
    if (!view) return [];
    const { year, month0 } = view;
    const firstKey = makeDateKey(year, month0 + 1, 1);
    const daysInMonth = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
    const cells: (DateKey | null)[] = Array(weekdayOf(firstKey)).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(makeDateKey(year, month0 + 1, d));
    while (cells.length % 7) cells.push(null);
    return cells;
  }, [view]);

  const canGoPrev = !!view && !!today && makeDateKey(view.year, view.month0 + 1, 1) > today;
  const canGoNext = !!view && !!lastDate && makeDateKey(view.year, view.month0 + 1, 31) < lastDate;
  const shiftMonth = (delta: number) =>
    setView((v) => {
      if (!v) return v;
      const d = new Date(Date.UTC(v.year, v.month0 + delta, 1));
      return { year: d.getUTCFullYear(), month0: d.getUTCMonth() };
    });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!date || !time) {
      setStatus("error");
      setFeedback("Please choose a date and time.");
      return;
    }
    setStatus("sending");
    setFeedback("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The server converts the Vancouver date/time itself; requestedStart is a fallback.
        body: JSON.stringify({
          ...form,
          requestedDate: date,
          requestedTime: time,
          requestedStart: businessTimeToUtc(date, time).toISOString(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        if (res.status === 409) {
          setTime(null);
          loadAvailability();
        }
        throw new Error(data.error || "Unable to submit your request.");
      }
      setStatus("success");
      setFeedback(
        "Your request has been received. It is pending review; this is not a confirmed appointment. We'll email you with an update.",
      );
      setForm(EMPTY_FORM);
    } catch (error) {
      setStatus("error");
      setFeedback(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") {
    return (
      <div className="booking-success">
        <CircleCheck size={34} />
        <span>REQUEST RECEIVED</span>
        <h2>Thank you. We’ll be in touch.</h2>
        <p>{feedback}</p>
        <small>Keep an eye on your inbox for the approval or an alternative time.</small>
      </div>
    );
  }

  const groupedSlots = slots.reduce<Record<string, string[]>>((acc, t) => {
    (acc[slotGroup(t)] ??= []).push(t);
    return acc;
  }, {});

  return (
    <form className="booking-form" onSubmit={submit}>
      <div className="form-heading">
        <span>CONSULTATION REQUEST</span>
        <h2>Choose a time to talk.</h2>
        <p>All times are Pacific Time (Vancouver). Your request is subject to confirmation.</p>
      </div>

      <label className="field-label" id="cal-label">
        Preferred date
      </label>
      <div className="cal" aria-labelledby="cal-label">
        <div className="cal-head">
          <button
            type="button"
            className="cal-nav"
            onClick={() => shiftMonth(-1)}
            disabled={!canGoPrev}
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <b aria-live="polite">{view ? monthLabel(view.year, view.month0) : " "}</b>
          <button
            type="button"
            className="cal-nav"
            onClick={() => shiftMonth(1)}
            disabled={!canGoNext}
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="cal-grid" role="grid">
          {WEEKDAYS.map((d) => (
            <span key={d} className="cal-dow" role="columnheader">
              {d}
            </span>
          ))}
          {grid.map((key, i) => {
            if (!key) return <span key={`pad-${i}`} className="cal-pad" />;
            const open = availabilityState !== "loading" && openSlots(key).length > 0;
            return (
              <button
                key={key}
                type="button"
                role="gridcell"
                className={`cal-day${date === key ? " selected" : ""}${key === today ? " today" : ""}`}
                disabled={!open}
                aria-pressed={date === key}
                aria-label={longDateLabel(key)}
                onClick={() => {
                  setDate(key);
                  setTime(null);
                }}
              >
                {Number(key.slice(8))}
              </button>
            );
          })}
        </div>
        {availabilityState === "error" && (
          <p className="cal-note">Live availability couldn’t load; times shown are our regular hours.</p>
        )}
      </div>

      <label className="field-label">
        {date ? `Available times · ${longDateLabel(date)}` : "Available request times"}
      </label>
      {availabilityState === "loading" || !clock ? (
        <p className="cal-note">
          <LoaderCircle className="spin" size={14} /> Loading availability…
        </p>
      ) : !date ? (
        <p className="cal-note">Choose a date to see open times.</p>
      ) : slots.length === 0 ? (
        <p className="cal-note">No open times left on this day. Please pick another date.</p>
      ) : (
        Object.entries(groupedSlots).map(([group, times]) => (
          <div key={group} className="slot-group">
            <small className="slot-group-label">{group}</small>
            <div className="time-options">
              {times.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`time-option ${time === t ? "selected" : ""}`}
                  aria-pressed={time === t}
                  onClick={() => setTime(t)}
                >
                  <Clock3 size={13} />
                  {formatSlotLabel(t)}
                </button>
              ))}
            </div>
          </div>
        ))
      )}

      <div className="form-divider" />
      <div className="form-grid">
        <label>
          Name *
          <input required maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" />
        </label>
        <label>
          Business email *
          <input
            required
            type="email"
            maxLength={254}
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="you@company.com"
          />
        </label>
        <label>
          Company
          <input maxLength={160} value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Company name" />
        </label>
        <label>
          Industry
          <select value={form.industry} onChange={(e) => set("industry", e.target.value)}>
            <option value="">Select industry</option>
            <option>Financial services</option>
            <option>Insurance</option>
            <option>Technology</option>
            <option>Healthcare</option>
            <option>Retail / supply chain</option>
            <option>Public sector</option>
            <option>Other</option>
          </select>
        </label>
      </div>
      <label className="message-label">
        What would you like to discuss?
        <textarea
          rows={4}
          maxLength={3000}
          value={form.message}
          onChange={(e) => set("message", e.target.value)}
          placeholder="A little context about your systems, project or challenge..."
        />
      </label>
      <div className="honeypot" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
        </label>
      </div>
      <button className="button button-dark form-submit" type="submit" disabled={status === "sending" || !date || !time}>
        {status === "sending" ? (
          <>
            Sending request <LoaderCircle className="spin" size={16} />
          </>
        ) : (
          <>
            Request this time <ArrowRight size={16} />
          </>
        )}
      </button>
      {status === "error" && (
        <p className="form-error" role="alert">
          {feedback}
        </p>
      )}
      <p className="form-privacy">Your details are used only to respond to this consultation request. No marketing list.</p>
    </form>
  );
}
