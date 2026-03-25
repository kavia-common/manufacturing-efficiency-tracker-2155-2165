import React from "react";

// PUBLIC_INTERFACE
export default function KpiCard({ title, value, meta, badge }) {
  /** Small KPI display card. */
  return (
    <section className="card" aria-label={title}>
      <div className="cardHeader">
        <h3>{title}</h3>
        {badge ? <span className={`badge ${badge.kind || ""}`}>{badge.text}</span> : <span />}
      </div>
      <div className="kpiValue">{value}</div>
      {meta ? <div className="kpiMeta">{meta}</div> : null}
    </section>
  );
}
