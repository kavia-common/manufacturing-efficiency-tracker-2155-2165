import { getApiBaseUrl } from "../config/env";

/**
 * Minimal fetch wrapper for JSON APIs.
 * If backend contracts differ, adjust the endpoint paths and payload shapes here.
 */
async function requestJson(path, { method = "GET", body, headers } = {}) {
  const base = getApiBaseUrl();
  const url = `${base}${path.startsWith("/") ? "" : "/"}${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(headers || {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // Attempt to parse JSON even on errors (backend may return structured error).
  const text = await res.text();
  const maybeJson = text ? safeJsonParse(text) : null;

  if (!res.ok) {
    const message =
      (maybeJson && (maybeJson.message || maybeJson.error)) ||
      `Request failed: ${res.status} ${res.statusText}`;
    const err = new Error(message);
    err.status = res.status;
    err.details = maybeJson || text;
    throw err;
  }

  return maybeJson;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// PUBLIC_INTERFACE
export const Api = {
  /**
   * Get current OEE KPI snapshot.
   * Expected (suggested) response:
   * {
   *   "lineId": "LINE-1",
   *   "ts": "2026-03-25T12:00:00Z",
   *   "availability": 0.92,
   *   "performance": 0.88,
   *   "quality": 0.97,
   *   "oee": 0.79,
   *   "goodCount": 970,
   *   "rejectCount": 30,
   *   "targetRatePerHr": 1200
   * }
   */
  async getKpis({ lineId } = {}) {
    const qs = lineId ? `?lineId=${encodeURIComponent(lineId)}` : "";
    return requestJson(`/api/kpis/current${qs}`);
  },

  /**
   * List operator events (recent).
   * Suggested response: { "items": [ ... ], "nextCursor": null }
   */
  async listEvents({ lineId, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (lineId) params.set("lineId", lineId);
    if (limit) params.set("limit", String(limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return requestJson(`/api/events${qs}`);
  },

  /**
   * Create an operator event.
   * Suggested payload:
   * {
   *   "lineId": "LINE-1",
   *   "type": "DOWNTIME_START" | "DOWNTIME_END" | "SCRAP" | "NOTE" | "MICROSTOP",
   *   "reasonCode": "MECH" | "MATERIAL" | ...,
   *   "quantity": 0,
   *   "startedAt": "...",
   *   "endedAt": "...",
   *   "note": "..."
   * }
   */
  async createEvent(payload) {
    return requestJson(`/api/events`, { method: "POST", body: payload });
  },

  /**
   * Get manager reports.
   * Suggested response:
   * {
   *   "range": { "from": "...", "to": "..." },
   *   "byShift": [ { "shift": "A", "oee": 0.78, ... } ],
   *   "downtimeTopReasons": [ { "reasonCode": "MECH", "minutes": 42 } ],
   *   "daily": [ { "date": "2026-03-24", "oee": 0.80, "availability": ... } ]
   * }
   */
  async getReports({ from, to, lineId } = {}) {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (lineId) params.set("lineId", lineId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return requestJson(`/api/reports/oee${qs}`);
  },
};
