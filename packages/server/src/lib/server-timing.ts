import type { Context } from "hono";
import { SLOW_IDENTIFY_REQUEST_LOG_MS } from "./constants/card-search";
import type { ServerTiming, ServerTimingEntry } from "./interfaces/server-timing";

export function createServerTiming(): ServerTiming {
  const startedAt = performance.now();
  const entries: ServerTimingEntry[] = [];
  return {
    async measure(name, run) {
      const start = performance.now();
      try {
        return await run();
      } finally {
        entries.push({ name, durationMs: performance.now() - start });
      }
    },
    header() {
      return [
        ...entries,
        { name: "total", durationMs: performance.now() - startedAt },
      ]
        .map(({ name, durationMs }) => `${name};dur=${durationMs.toFixed(1)}`)
        .join(", ");
    },
    totalMs() {
      return performance.now() - startedAt;
    },
  };
}

export function withServerTiming<T>(
  c: Context,
  timing: ServerTiming,
  routeName: string,
  respond: () => T,
): T {
  const header = timing.header();
  c.header("Server-Timing", header);
  if (timing.totalMs() >= SLOW_IDENTIFY_REQUEST_LOG_MS)
    console.warn(`[card-search] slow ${routeName}: ${header}`);
  return respond();
}
