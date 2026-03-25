// PUBLIC_INTERFACE
export function pct(value, digits = 0) {
  /** Format a decimal (0..1) as percent string. */
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return `${(Number(value) * 100).toFixed(digits)}%`;
}

// PUBLIC_INTERFACE
export function num(value) {
  /** Format a number with grouping. */
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  return new Intl.NumberFormat().format(Number(value));
}

// PUBLIC_INTERFACE
export function isoToLocalTime(iso) {
  /** Convert ISO timestamp to local time string. */
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}
