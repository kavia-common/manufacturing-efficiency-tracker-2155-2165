import React, { useEffect, useMemo, useState } from "react";
import AppShell from "../components/AppShell";
import { Api } from "../api/client";
import { isoToLocalTime } from "../utils/format";

const EVENT_TYPES = [
  { value: "DOWNTIME_START", label: "Downtime start" },
  { value: "DOWNTIME_END", label: "Downtime end" },
  { value: "MICROSTOP", label: "Microstop" },
  { value: "SCRAP", label: "Scrap / Reject" },
  { value: "NOTE", label: "Note" },
];

const REASONS = [
  { value: "", label: "—" },
  { value: "MECH", label: "Mechanical" },
  { value: "MATERIAL", label: "Material" },
  { value: "QUALITY", label: "Quality" },
  { value: "CHANGEOVER", label: "Changeover" },
  { value: "OTHER", label: "Other" },
];

// PUBLIC_INTERFACE
export default function OperatorPage() {
  /** Operator workflow: log events and see recent logs. */
  const [lineId, setLineId] = useState("LINE-1");

  const [type, setType] = useState("DOWNTIME_START");
  const [reasonCode, setReasonCode] = useState("MECH");
  const [quantity, setQuantity] = useState(0);
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const canHaveReason = useMemo(() => type !== "NOTE", [type]);
  const canHaveQty = useMemo(() => type === "SCRAP", [type]);

  async function refreshEvents() {
    setLoadingEvents(true);
    try {
      const data = await Api.listEvents({ lineId, limit: 25 });
      setEvents(data?.items || []);
    } catch (e) {
      // If backend isn't ready, keep UI usable and show stub feedback.
      setFeedback({ kind: "error", message: `Could not load events (${e.message}).` });
    } finally {
      setLoadingEvents(false);
    }
  }

  useEffect(() => {
    refreshEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineId]);

  async function submitEvent(e) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      lineId,
      type,
      reasonCode: canHaveReason ? (reasonCode || null) : null,
      quantity: canHaveQty ? Number(quantity || 0) : 0,
      note: note || "",
      ts: new Date().toISOString(),
    };

    try {
      await Api.createEvent(payload);
      setFeedback({ kind: "ok", message: "Event submitted." });
      setNote("");
      setQuantity(0);
      await refreshEvents();
    } catch (err) {
      setFeedback({ kind: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Operator Event Logging"
      subtitle="Log production events and downtimes. Data feeds real-time OEE computations."
    >
      <div className="cardGrid">
        <div className="card" style={{ gridColumn: "span 7" }}>
          <div className="cardHeader">
            <h3>Log an event</h3>
            <small>Line: {lineId}</small>
          </div>

          <form onSubmit={submitEvent}>
            <div className="fieldRow">
              <div className="field" style={{ gridColumn: "span 4" }}>
                <label htmlFor="lineId">Line</label>
                <input
                  id="lineId"
                  className="input"
                  value={lineId}
                  onChange={(e) => setLineId(e.target.value)}
                  placeholder="LINE-1"
                />
              </div>

              <div className="field" style={{ gridColumn: "span 4" }}>
                <label htmlFor="type">Type</label>
                <select
                  id="type"
                  className="select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field" style={{ gridColumn: "span 4" }}>
                <label htmlFor="reason">Reason</label>
                <select
                  id="reason"
                  className="select"
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  disabled={!canHaveReason}
                >
                  {REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field" style={{ gridColumn: "span 4" }}>
                <label htmlFor="qty">Reject qty</label>
                <input
                  id="qty"
                  className="input"
                  type="number"
                  min={0}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  disabled={!canHaveQty}
                />
                <div className="helpText">Used for SCRAP events only.</div>
              </div>

              <div className="field" style={{ gridColumn: "span 8" }}>
                <label htmlFor="note">Note</label>
                <textarea
                  id="note"
                  className="textarea"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional details (machine, part, symptoms, actions taken)…"
                />
              </div>
            </div>

            <div className="hr" />

            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <button className="btn btnPrimary" type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit event"}
              </button>
              <button
                className="btn"
                type="button"
                onClick={refreshEvents}
                disabled={loadingEvents}
              >
                {loadingEvents ? "Refreshing…" : "Refresh recent events"}
              </button>
              {feedback ? (
                <span
                  className={`badge ${
                    feedback.kind === "ok" ? "badgeInfo" : "badgeDanger"
                  }`}
                >
                  {feedback.message}
                </span>
              ) : null}
            </div>
          </form>
        </div>

        <div className="card" style={{ gridColumn: "span 5" }}>
          <div className="cardHeader">
            <h3>Recent events</h3>
            <small>{loadingEvents ? "Loading…" : `${events.length} shown`}</small>
          </div>

          <table className="table" aria-label="Recent operator events">
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>Reason</th>
                <th>Qty</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ color: "var(--text-muted)" }}>
                    No events yet (or backend not connected).
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id || `${ev.ts}-${ev.type}-${Math.random()}`}>
                    <td>{isoToLocalTime(ev.ts || ev.createdAt)}</td>
                    <td style={{ fontWeight: 700 }}>{ev.type}</td>
                    <td>{ev.reasonCode || "—"}</td>
                    <td>{ev.quantity ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
