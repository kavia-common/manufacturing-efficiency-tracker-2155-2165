import React, { useEffect, useMemo, useState } from "react";
import AppShell from "../components/AppShell";
import { Api } from "../api/client";
import { num, pct } from "../utils/format";

function isoDateOnly(d) {
  return new Date(d).toISOString().slice(0, 10);
}

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 7);
  return { from: isoDateOnly(from), to: isoDateOnly(to) };
}

// PUBLIC_INTERFACE
export default function ManagerPage() {
  /** Manager view: reports, trends, shift comparisons, downtime top reasons. */
  const [{ from, to }, setRange] = useState(defaultRange);
  const [lineId, setLineId] = useState("LINE-1");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  const computedSummary = useMemo(() => {
    const daily = data?.daily || [];
    if (daily.length === 0) return null;
    const avg = (key) => daily.reduce((acc, x) => acc + (Number(x[key]) || 0), 0) / daily.length;
    return {
      oee: avg("oee"),
      availability: avg("availability"),
      performance: avg("performance"),
      quality: avg("quality"),
    };
  }, [data]);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await Api.getReports({ from, to, lineId });
      setData(res || null);
    } catch (e) {
      setErr(e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppShell
      title="Manager Reports"
      subtitle="Shift comparisons, downtime analysis, and OEE trends for data-driven improvements."
    >
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="fieldRow">
          <div className="field" style={{ gridColumn: "span 3" }}>
            <label htmlFor="line">Line</label>
            <input
              id="line"
              className="input"
              value={lineId}
              onChange={(e) => setLineId(e.target.value)}
              placeholder="LINE-1"
            />
          </div>
          <div className="field" style={{ gridColumn: "span 3" }}>
            <label htmlFor="from">From</label>
            <input
              id="from"
              className="input"
              type="date"
              value={from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            />
          </div>
          <div className="field" style={{ gridColumn: "span 3" }}>
            <label htmlFor="to">To</label>
            <input
              id="to"
              className="input"
              type="date"
              value={to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            />
          </div>
          <div className="field" style={{ gridColumn: "span 3", alignSelf: "end" }}>
            <button className="btn btnPrimary" type="button" onClick={load} disabled={loading}>
              {loading ? "Loading…" : "Run report"}
            </button>
            {err ? <div className="helpText" style={{ color: "var(--ocean-error)" }}>{err}</div> : null}
          </div>
        </div>
      </div>

      <div className="cardGrid">
        <div className="card" style={{ gridColumn: "span 4" }}>
          <div className="cardHeader">
            <h3>Average OEE</h3>
            <small>{from} → {to}</small>
          </div>
          <div className="kpiValue">{pct(computedSummary?.oee, 0)}</div>
          <div className="kpiMeta">Calculated from daily series</div>
        </div>

        <div className="card" style={{ gridColumn: "span 8" }}>
          <div className="cardHeader">
            <h3>Shift comparison</h3>
            <small>Suggested backend field: byShift[]</small>
          </div>
          <table className="table" aria-label="Shift comparison table">
            <thead>
              <tr>
                <th>Shift</th>
                <th>OEE</th>
                <th>Avail</th>
                <th>Perf</th>
                <th>Qual</th>
              </tr>
            </thead>
            <tbody>
              {(data?.byShift || []).length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: "var(--text-muted)" }}>
                    No shift data returned yet (backend contract can populate byShift).
                  </td>
                </tr>
              ) : (
                data.byShift.map((s) => (
                  <tr key={s.shift}>
                    <td style={{ fontWeight: 800 }}>{s.shift}</td>
                    <td>{pct(s.oee, 0)}</td>
                    <td>{pct(s.availability, 0)}</td>
                    <td>{pct(s.performance, 0)}</td>
                    <td>{pct(s.quality, 0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="card" style={{ gridColumn: "span 6" }}>
          <div className="cardHeader">
            <h3>Top downtime reasons</h3>
            <small>Suggested backend field: downtimeTopReasons[]</small>
          </div>
          <table className="table" aria-label="Downtime top reasons table">
            <thead>
              <tr>
                <th>Reason</th>
                <th>Minutes</th>
              </tr>
            </thead>
            <tbody>
              {(data?.downtimeTopReasons || []).length === 0 ? (
                <tr>
                  <td colSpan={2} style={{ color: "var(--text-muted)" }}>
                    No downtime reason data returned yet.
                  </td>
                </tr>
              ) : (
                data.downtimeTopReasons.map((r) => (
                  <tr key={r.reasonCode}>
                    <td style={{ fontWeight: 800 }}>{r.reasonCode}</td>
                    <td>{num(r.minutes)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="card" style={{ gridColumn: "span 6" }}>
          <div className="cardHeader">
            <h3>Daily trend</h3>
            <small>Suggested backend field: daily[]</small>
          </div>
          <table className="table" aria-label="Daily OEE trend table">
            <thead>
              <tr>
                <th>Date</th>
                <th>OEE</th>
                <th>Avail</th>
                <th>Perf</th>
                <th>Qual</th>
              </tr>
            </thead>
            <tbody>
              {(data?.daily || []).length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: "var(--text-muted)" }}>
                    No daily data returned yet.
                  </td>
                </tr>
              ) : (
                data.daily.map((d) => (
                  <tr key={d.date}>
                    <td style={{ fontWeight: 800 }}>{d.date}</td>
                    <td>{pct(d.oee, 0)}</td>
                    <td>{pct(d.availability, 0)}</td>
                    <td>{pct(d.performance, 0)}</td>
                    <td>{pct(d.quality, 0)}</td>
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
