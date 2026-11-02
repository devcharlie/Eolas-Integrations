"use client";

import { FormEvent, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Clock3, LoaderCircle } from "lucide-react";

function dateValue(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function nextBusinessDays() {
  const result: Date[] = [];
  const current = new Date();
  current.setDate(current.getDate() + 1);
  while (result.length < 14) {
    if (current.getDay() !== 0 && current.getDay() !== 6) result.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return result;
}

// Pacific Time is UTC-8 in winter and UTC-7 during daylight saving. Deriving the offset from
// the chosen date keeps the submitted instant correct on both sides of the DST boundary.
function pacificOffset(day: string, time: string) {
  const naive = new Date(`${day}T${time}:00Z`);
  const pacific = new Date(naive.toLocaleString("en-US", { timeZone: "America/Vancouver" }));
  const utc = new Date(naive.toLocaleString("en-US", { timeZone: "UTC" }));
  const hours = Math.round((utc.getTime() - pacific.getTime()) / 3_600_000);
  return `-${String(hours).padStart(2, "0")}:00`;
}

export function BookingForm() {
  const dates = useMemo(nextBusinessDays, []);
  const [day, setDay] = useState(dateValue(dates[0]));
  const [time, setTime] = useState("10:00");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState({ name: "", email: "", company: "", industry: "", message: "", website: "" });
  const times = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30"];

  const update = (key: keyof typeof fields, value: string) => setFields(old => ({ ...old, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setMessage("");
    const requestedStart = new Date(`${day}T${time}:00${pacificOffset(day, time)}`).toISOString();
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestedStart })
      });
      const data = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to submit your request.");
      setStatus("success");
      setMessage("Your request has been received. It is pending review; this is not a confirmed appointment. We'll email you with an update.");
      setFields({ name: "", email: "", company: "", industry: "", message: "", website: "" });
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  if (status === "success") return <div className="booking-success"><CheckCircle2 size={34} /><span>REQUEST RECEIVED</span><h2>Thank you. We&rsquo;ll be in touch.</h2><p>{message}</p><small>Keep an eye on your inbox for the approval or an alternative time.</small></div>;

  return <form className="booking-form" onSubmit={submit}>
    <div className="form-heading"><span>CONSULTATION REQUEST</span><h2>Choose a time to talk.</h2><p>All times are Pacific Time (Vancouver). Your request is subject to confirmation.</p></div>
    <label className="field-label">Preferred date</label>
    <div className="date-options">{dates.map(date => <button type="button" key={dateValue(date)} className={`date-option ${day === dateValue(date) ? "selected" : ""}`} onClick={() => setDay(dateValue(date))}><small>{date.toLocaleDateString("en-CA", { weekday: "short" })}</small><b>{date.getDate()}</b><small>{date.toLocaleDateString("en-CA", { month: "short" })}</small></button>)}</div>
    <label className="field-label">Available request times</label>
    <div className="time-options">{times.map(t => <button type="button" key={t} className={`time-option ${time === t ? "selected" : ""}`} onClick={() => setTime(t)}><Clock3 size={13} />{t}</button>)}</div>
    <div className="form-divider" />
    <div className="form-grid">
      <label>Name *<input required maxLength={120} value={fields.name} onChange={e => update("name", e.target.value)} placeholder="Your name" /></label>
      <label>Business email *<input required type="email" maxLength={254} value={fields.email} onChange={e => update("email", e.target.value)} placeholder="you@company.com" /></label>
      <label>Company<input maxLength={160} value={fields.company} onChange={e => update("company", e.target.value)} placeholder="Company name" /></label>
      <label>Industry<select value={fields.industry} onChange={e => update("industry", e.target.value)}><option value="">Select industry</option><option>Financial services</option><option>Insurance</option><option>Technology</option><option>Healthcare</option><option>Retail / supply chain</option><option>Public sector</option><option>Other</option></select></label>
    </div>
    <label className="message-label">What would you like to discuss?<textarea rows={4} maxLength={3000} value={fields.message} onChange={e => update("message", e.target.value)} placeholder="A little context about your systems, project or challenge..." /></label>
    <div className="honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={e => update("website", e.target.value)} /></label></div>
    <button className="button button-dark form-submit" type="submit" disabled={status === "sending"}>{status === "sending" ? <>Sending request <LoaderCircle className="spin" size={16} /></> : <>Request this time <ArrowRight size={16} /></>}</button>
    {status === "error" && <p className="form-error" role="alert">{message}</p>}
    <p className="form-privacy">Your details are used only to respond to this consultation request. No marketing list.</p>
  </form>;
}
