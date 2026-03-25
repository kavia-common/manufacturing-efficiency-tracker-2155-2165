/**
 * Centralized environment configuration.
 * Uses container-provided env vars:
 * - REACT_APP_API_BASE
 * - REACT_APP_BACKEND_URL (fallback)
 * - REACT_APP_WS_URL
 * - REACT_APP_FEATURE_FLAGS (optional, comma-separated)
 */

// PUBLIC_INTERFACE
export function getApiBaseUrl() {
  /**
   * Resolve the backend API base URL.
   * Preference: REACT_APP_API_BASE, fallback: REACT_APP_BACKEND_URL, else "" (relative).
   */
  const raw = (process.env.REACT_APP_API_BASE || process.env.REACT_APP_BACKEND_URL || "").trim();
  return raw.replace(/\/+$/, "");
}

// PUBLIC_INTERFACE
export function getWsUrl() {
  /**
   * Resolve the Socket.io server URL.
   * If not provided, falls back to API base URL (common deployment pattern).
   */
  const raw = (process.env.REACT_APP_WS_URL || "").trim();
  const fallback = getApiBaseUrl();
  const resolved = (raw || fallback || "").replace(/\/+$/, "");
  return resolved;
}

// PUBLIC_INTERFACE
export function getFeatureFlags() {
  /** Parse REACT_APP_FEATURE_FLAGS into a Set of lowercase flags. */
  const raw = (process.env.REACT_APP_FEATURE_FLAGS || "").trim();
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}
