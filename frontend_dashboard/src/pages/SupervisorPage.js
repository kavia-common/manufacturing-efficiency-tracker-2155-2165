import React, { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "../components/AppShell";
import KpiCard from "../components/KpiCard";
import { Api } from "../api/client";
import { getSocket } from "../realtime/socket";
import { isoToLocalTime, num, pct } from "../utils/format";

function classifyOee(oee) {
  if (oee === null || oee === undefined) return { text: "No data", kind: "" };
  if (oee >= 0.85) return { text: "Healthy", kind: "badgeInfo" };
  if (oee >= 0.70) return { text: "Watch", kind: "" };
  return { text: "At risk", kind: "badgeDanger" };
}

// PUBLIC_INTERFACE
export default function SupervisorPage() {
  /** Supervisor view: live OEE dashboard with realtime updates. */
  const [lineId, setLineId] = useState("LINE-1");
  const [kpi, setKpi] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);

  const mountedRef = useRef(true);

  const badge = useMemo(() => classifyOee(kpi?.oee), [kpi?.oee]);

  async function loadSnapshot() {
    try {
      setError(null);
      const data = await Api.getKpis({ lineId });
      if (!mountedRef.current) return;
      setKpi(data || null);
      setLastUpdate(new Date().toISOString());
    } catch (e) {
      if (!mountedRef.current) return;
      setError(e.message);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    loadSnapshot();

    // Fallback polling (e.g. if websocket doesn't publish or is down)
    const interval = window.setInterval(loadSnapshot, 15_000);

    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineId]);

  useEffect(() => {
    const socket = getSocket();

    const onKpiUpdate = (payload) => {
      // Suggested contract: { lineId, ...kpis }
      if (!payload) return;
      if (payload.lineId && payload.lineId !== lineId) return;
      setKpi(payload);
      setLastUpdate(new Date().toISOString());
    };

    socket.on("kpi:update", onKpiUpdate);
    return () => socket.off("kpi:update", onKpiUpdate);
  }, [lineId]);

  return (
    <AppShell
      title="Supervisor Live Dashboard"
      subtitle="Realtime KPIs and current performance. Updates via Socket.io with API fallback."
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
          <div className="field" style={{ gridColumn: "span 9" }}>
            <label>Status</label>
            <div className="helpText">
              Last update: <strong>{isoToLocalTime(lastUpdate)}</strong>
              {error ? (
                <>
                  {" "}
                  • <span style={{ color: "var(--ocean-error)" }}>API error: {error}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="cardGrid">
        <div style={{ gridColumn: "span 3" }}>
          <KpiCard
            title="OEE"
            value={pct(kpi?.oee, 0)}
            meta="Overall Equipment Effectiveness"
            badge={{ text: badge.text, kind: badge.kind }}
          />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <KpiCard title="Availability" value={pct(kpi?.availability, 0)} meta="Runtime vs planned" />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <KpiCard title="Performance" value={pct(kpi?.performance, 0)} meta="Speed vs ideal" />
        </div>
        <div style={{ gridColumn: "span 3" }}>
          <KpiCard title="Quality" value={pct(kpi?.quality, 0)} meta="Good vs total" />
        </div>

        <div className="card" style={{ gridColumn: "span 6" }}>
          <div className="cardHeader">
            <h3>Counts</h3>
            <small>Shift-to-date snapshot</small>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>Value</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Good count</td>
                <td style={{ fontWeight: 800 }}>{num(kpi?.goodCount)}</td>
                <td className="helpText">Accepted production</td>
              </tr>
              <tr>
                <td>Reject count</td>
                <td style={{ fontWeight: 800 }}>{num(kpi?.rejectCount)}</td>
                <td className="helpText">Scrap/rework events</td>
              </tr>
              <tr>
                <td>Target rate</td>
                <td style={{ fontWeight: 800 }}>{kpi?.targetRatePerHr ? `${num(kpi.targetRatePerHr)}/hr` : "—"}</td>
                <td className="helpText">Ideal rate for line</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="card" style={{ gridColumn: "span 6" }}>
          <div className="cardHeader">
            <h3>Live notes</h3>
            <small>Use alerts/events to drive actions</small>
          </div>
          <p className="helpText" style={{ marginTop: 0 }}>
            This panel is a placeholder for alert streams (e.g. microstops > threshold, prolonged
            downtime). Suggested realtime event: <code>alert:new</code>.
          </p>
          <div className="toast" style={{ borderColor: "rgba(245,158,11,0.25)" }}>
            <div style={{ fontWeight: 800 }}>Suggested next step</div>
            <div className="helpText">
              Connect backend to emit <code>kpi:update</code> and <code>alert:new</code> Socket.io events.
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
