import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { ServerType } from "@hono/node-server";
import {
  LONG_LIVED_RESPONSE_CONTENT_TYPES,
  SHUTDOWN_DRAIN_CHECK_INTERVAL_MS,
  SHUTDOWN_REQUEST_DRAIN_MS,
  SHUTDOWN_STATE_SAVE_MS,
} from "./constants/server";

function isLongLivedResponse(response: ServerResponse): boolean {
  const contentType = String(response.getHeader("content-type") ?? "");
  return LONG_LIVED_RESPONSE_CONTENT_TYPES.some((longLived) => contentType.startsWith(longLived));
}

export function createServerDrain(server: Server, drainMs = SHUTDOWN_REQUEST_DRAIN_MS): () => Promise<void> {
  const openResponses = new Set<ServerResponse>();
  server.on("request", (_request: IncomingMessage, response: ServerResponse) => {
    openResponses.add(response);
    response.once("close", () => openResponses.delete(response));
  });

  return async () => {
    server.close();
    const deadline = Date.now() + drainMs;
    while (Date.now() < deadline && ![...openResponses].every(isLongLivedResponse)) {
      await new Promise<void>((resolve) => setTimeout(resolve, SHUTDOWN_DRAIN_CHECK_INTERVAL_MS));
      server.closeIdleConnections();
    }
  };
}

export function stopServerOnTerminationSignal(server: ServerType, saveUnwrittenState: () => Promise<unknown>): void {
  const drain = createServerDrain(server as Server);
  let isStopping = false;
  const stop = async (signal: NodeJS.Signals) => {
    if (isStopping) process.exit(1);
    isStopping = true;
    console.log(`[server] ${signal} received, finishing open requests`);
    await drain();
    await Promise.race([
      saveUnwrittenState().catch((error: unknown) => console.error("[server] Saving usage on shutdown failed", error)),
      new Promise<void>((resolve) => setTimeout(resolve, SHUTDOWN_STATE_SAVE_MS)),
    ]);
    process.exit(0);
  };
  process.on("SIGTERM", (signal) => void stop(signal));
  process.on("SIGINT", (signal) => void stop(signal));
}
