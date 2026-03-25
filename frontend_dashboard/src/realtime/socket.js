import { io } from "socket.io-client";
import { getWsUrl } from "../config/env";

/**
 * Socket event contract (suggested/stub):
 * - connect / disconnect handled by socket.io
 * - "kpi:update" => payload: same shape as Api.getKpis() result
 * - "alert:new" => payload: { id, severity, message, ts, lineId }
 */

let socketSingleton = null;

// PUBLIC_INTERFACE
export function getSocket() {
  /** Get (and lazily create) the app Socket.io connection. */
  if (socketSingleton) return socketSingleton;

  const url = getWsUrl();
  socketSingleton = io(url, {
    transports: ["websocket", "polling"],
    autoConnect: true,
  });

  return socketSingleton;
}

// PUBLIC_INTERFACE
export function closeSocket() {
  /** Close and reset the singleton socket. */
  if (!socketSingleton) return;
  socketSingleton.disconnect();
  socketSingleton = null;
}
