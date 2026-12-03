import { z } from "zod";
import {
  SCAN_TIMING_MAX_DURATION_MS,
  SCAN_TIMING_SPAN_LIMIT,
  SCAN_TIMING_STAGES,
} from "../constants/scan-timing.constant";

const duration = z.number().finite().min(0).max(SCAN_TIMING_MAX_DURATION_MS);
const stage = z.enum(
  SCAN_TIMING_STAGES as [
    (typeof SCAN_TIMING_STAGES)[number],
    ...(typeof SCAN_TIMING_STAGES)[number][],
  ],
);
const identifier = z.string().min(1).max(128);
export const scanTimingSettingsSchema = z
  .object({ enabled: z.boolean() })
  .strict();
export const scanTimingRecordSchema = z.object({
  traceId: identifier,
  sessionId: identifier,
  source: z.enum(["host", "browser"]),
  origin: z.enum([
    "feed-request",
    "pipelined-feed-confirmed",
    "browser-capture",
  ]),
  startedAt: z.number().finite().nonnegative(),
  recordedAt: z.number().finite().nonnegative(),
  scanId: identifier.optional(),
  binNumber: z.number().int().nonnegative().optional(),
  matched: z.boolean().optional(),
  attempts: z.number().int().min(0).max(1000).optional(),
  prefetched: z.boolean().optional(),
  outcome: z.string().min(1).max(64),
  totalMs: duration,
  sortedAtMs: duration.nullable(),
  pendingStages: z.array(stage).max(SCAN_TIMING_SPAN_LIMIT),
  spans: z
    .array(
      z.object({
        stage,
        startMs: duration,
        durationMs: duration,
        outcome: z.enum(["ok", "failed"]),
      }),
    )
    .max(SCAN_TIMING_SPAN_LIMIT),
  truncated: z.boolean(),
});
