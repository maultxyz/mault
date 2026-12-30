import { isPiHost } from "../pi-host";

export const SHUTDOWN_REQUEST_DRAIN_MS = 8_000;
export const SHUTDOWN_STATE_SAVE_MS = 1_000;
export const SHUTDOWN_DRAIN_CHECK_INTERVAL_MS = 100;
export const LONG_LIVED_RESPONSE_CONTENT_TYPES: readonly string[] = ["text/event-stream", "multipart/x-mixed-replace"];
export const API_PORT = parseInt(process.env.PORT ?? "3001");

export function getApiHost(): string {
  return process.env.API_HOST?.trim() || (isPiHost() ? "127.0.0.1" : "0.0.0.0");
}

export const PUBLIC_REQUEST_BODY_MAX_BYTES = 1024 * 1024;
export const WEBSOCKET_MAX_MESSAGE_BYTES = 2 * 1024 * 1024;
export const REQUEST_BODY_MAX_BYTES = 32 * 1024 * 1024;
export const API_COMPRESSION_OFF_VALUE = "off";
export const API_KEEP_ALIVE_TIMEOUT_MS = 75_000;
