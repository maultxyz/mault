import type { SSEStreamingApi } from "hono/streaming";
import {
  SSE_HEARTBEAT_COMMENT,
  SSE_HEARTBEAT_INTERVAL_MS,
} from "./constants/sse";

export function startSseHeartbeat(stream: SSEStreamingApi): () => void {
  const heartbeatTimer = setInterval(() => {
    stream.write(SSE_HEARTBEAT_COMMENT).catch(() => {});
  }, SSE_HEARTBEAT_INTERVAL_MS);
  return () => clearInterval(heartbeatTimer);
}
