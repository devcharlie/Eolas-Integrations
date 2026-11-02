"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, LoaderCircle, LogOut, RefreshCw, X } from "lucide-react";
import type { Booking } from "@/lib/types";

const TOKEN_KEY = "eolas-admin-token";

function readStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function ManageConsole() {
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => setToken(readStoredToken()), []);

  const load = useCallback(async (activeToken: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/bookings", { headers: { Authorization: `Bearer ${activeToken}` } });
      if (response.status === 401) throw new Error("That token was not accepted.");
      if (!response.ok) throw new Error("Could not load consultation requests.");
      const data = await response.json() as { bookings: Booking[] };
      setBookings(data.bookings);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong.");
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) void load(token);
  }, [token, load]);

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = tokenInput.trim();
    if (!value) return;
    try {
      sessionStorage.setItem(TOKEN_KEY, value);
    } catch {
      // Private browsing can block storage; the token still works for this render.
    }
    setToken(value);
    setTokenInput("");
  }

  function signOut() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Nothing to clean up.
    }
    setToken("");
    setBookings([]);
  }

  async function decide(id: string, decision: "approved" | "declined") {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch("/api/admin/bookings", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id, decision })
      });
      const data = await response.json() as { error?: string; warning?: string };
      if (!response.ok) throw new Error(data.error || "The decision could not be saved.");
      if (data.warning) setError(data.warning);
      await load(token);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  if (!token) {
    return <main className="manage-shell">
      <form className="manage-gate" onSubmit={signIn}>
        <span>EOLAS / PRIVATE</span>
        <h1>Booking review</h1>
        <p>Enter the admin token to review consultation requests.</p>
        <input type="password" value={tokenInput} onChange={e => setTokenInput(e.target.value)} placeholder="Admin token" autoComplete="off" />
        <button className="button button-dark" type="submit">Open console</button>
      </form>
    </main>;
  }

  const pending = bookings.filter(b => b.status === "pending");
  const reviewed = bookings.filter(b => b.status !== "pending");

  return <main className="manage-shell">
    <div className="manage-inner">
      <header className="manage-head">
        <div><span>EOLAS / PRIVATE</span><h1>Consultation requests</h1></div>
        <div className="manage-actions">
          <button type="button" onClick={() => void load(token)} disabled={loading}>{loading ? <LoaderCircle className="spin" size={14} /> : <RefreshCw size={14} />} Refresh</button>
          <button type="button" onClick={signOut}><LogOut size={14} /> Sign out</button>
        </div>
      </header>

      {error && <p className="manage-error" role="alert">{error}</p>}

      <h2 className="manage-group">Awaiting review ({pending.length})</h2>
      {pending.length === 0 && !loading && <p className="manage-empty">Nothing waiting. New requests appear here.</p>}
      {pending.map(booking => <article className="manage-card" key={booking.id}>
        <div className="manage-card-main">
          <time>{new Date(booking.requested_start).toLocaleString("en-CA", { dateStyle: "full", timeStyle: "short", timeZone: "America/Vancouver" })} PT</time>
          <h3>{booking.name}{booking.company ? ` — ${booking.company}` : ""}</h3>
          <p className="manage-meta"><a href={`mailto:${booking.email}`}>{booking.email}</a>{booking.industry ? ` · ${booking.industry}` : ""}</p>
          {booking.message && <p className="manage-message">{booking.message}</p>}
        </div>
        <div className="manage-decide">
          <button type="button" className="approve" disabled={busyId === booking.id} onClick={() => void decide(booking.id, "approved")}><Check size={14} /> Approve</button>
          <button type="button" className="decline" disabled={busyId === booking.id} onClick={() => void decide(booking.id, "declined")}><X size={14} /> Decline</button>
        </div>
      </article>)}

      <h2 className="manage-group">Reviewed ({reviewed.length})</h2>
      {reviewed.length === 0 && <p className="manage-empty">No decisions yet.</p>}
      {reviewed.map(booking => <article className={`manage-card is-${booking.status}`} key={booking.id}>
        <div className="manage-card-main">
          <time>{new Date(booking.requested_start).toLocaleString("en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Vancouver" })} PT</time>
          <h3>{booking.name}{booking.company ? ` — ${booking.company}` : ""}</h3>
          <p className="manage-meta">{booking.email}</p>
        </div>
        <span className="manage-status">{booking.status.toUpperCase()}</span>
      </article>)}
    </div>
  </main>;
}
