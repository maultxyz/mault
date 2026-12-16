import {
  SCAN_TIMING_SPAN_LIMIT,
  SCAN_TIMING_STAGES,
} from "./constants/scan-timing.constant";
import type {
  ScanTimingMetadata,
  ScanTimingOrigin,
  ScanTimingRecord,
  ScanTimingSource,
  ScanTimingSpan,
  ScanTimingStage,
  ScanTimingStatistics,
  ScanTimingStageSummary,
} from "./interfaces/scan-timing.interface";

export class ScanTiming {
  readonly traceId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  sessionId = this.traceId;
  readonly startedAt: number;
  readonly spans: ScanTimingSpan[] = [];
  readonly metadata: ScanTimingMetadata = {};
  private startedAtUnix = Date.now();
  private sortedAtMs: number | null = null;
  private finished = false;
  private truncated = false;
  private active = new Map<symbol, ScanTimingStage>();

  readonly source: ScanTimingSource;
  readonly origin: ScanTimingOrigin;
  private emit: (record: ScanTimingRecord) => void;
  private now: () => number;

  constructor(
    source: ScanTimingSource,
    origin: ScanTimingOrigin,
    emit: (record: ScanTimingRecord) => void,
    now: () => number = () => performance.now(),
  ) {
    this.source = source;
    this.origin = origin;
    this.emit = emit;
    this.now = now;
    this.startedAt = now();
  }

  start(stage: ScanTimingStage) {
    const start = this.now();
    const key = Symbol(stage);
    this.active.set(key, stage);
    let ended = false;
    return (outcome: "ok" | "failed") => {
      if (ended) return;
      ended = true;
      this.active.delete(key);
      if (this.finished) return;
      if (this.spans.length >= SCAN_TIMING_SPAN_LIMIT) {
        this.truncated = true;
        return;
      }
      this.spans.push({
        stage,
        startMs: this.round(start - this.startedAt),
        durationMs: this.round(this.now() - start),
        outcome,
      });
    };
  }

  recordSpanEndingNow(stage: ScanTimingStage, durationMs: number) {
    if (this.finished) return;
    if (this.spans.length >= SCAN_TIMING_SPAN_LIMIT) {
      this.truncated = true;
      return;
    }
    const end = this.now();
    const start = Math.max(this.startedAt, end - Math.max(0, durationMs));
    this.spans.push({
      stage,
      startMs: this.round(start - this.startedAt),
      durationMs: this.round(end - start),
      outcome: "ok",
    });
  }

  confirmSorted() {
    if (!this.finished)
      this.sortedAtMs = this.round(this.now() - this.startedAt);
  }

  measure<T>(stage: ScanTimingStage, work: () => T): T {
    const end = this.start(stage);
    try {
      const result = work();
      if (
        result != null &&
        typeof (result as unknown as PromiseLike<unknown>).then === "function"
      ) {
        return Promise.resolve(result).then(
          (value) => {
            end("ok");
            return value;
          },
          (error: unknown) => {
            end("failed");
            throw error;
          },
        ) as T;
      }
      end("ok");
      return result;
    } catch (error) {
      end("failed");
      throw error;
    }
  }

  finish(outcome: string) {
    if (this.finished) return;
    this.finished = true;
    this.emit({
      traceId: this.traceId,
      sessionId: this.sessionId,
      source: this.source,
      origin: this.origin,
      startedAt: this.startedAtUnix,
      recordedAt: Date.now(),
      ...this.metadata,
      outcome,
      totalMs: this.round(this.now() - this.startedAt),
      sortedAtMs: this.sortedAtMs,
      pendingStages: [...this.active.values()].slice(0, SCAN_TIMING_SPAN_LIMIT),
      spans: this.spans.slice(),
      truncated: this.truncated,
    });
  }

  private round(value: number) {
    return Math.round(Math.max(0, value) * 10) / 10;
  }
}

export function scanTimingStatistics(
  values: number[],
): ScanTimingStatistics | null {
  if (!values.length) return null;
  const ordered = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return {
    count: values.length,
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    median:
      ordered.length % 2
        ? ordered[middle]
        : (ordered[middle - 1] + ordered[middle]) / 2,
    p95: ordered[Math.ceil(ordered.length * 0.95) - 1],
    maximum: ordered[ordered.length - 1],
  };
}

export function scanTimingCoveredMs(spans: readonly ScanTimingSpan[]) {
  let end = 0;
  let covered = 0;
  for (const span of spans.slice().sort((a, b) => a.startMs - b.startMs)) {
    const stop = span.startMs + span.durationMs;
    covered += Math.max(0, stop - Math.max(span.startMs, end));
    end = Math.max(end, stop);
  }
  return covered;
}

export function summarizeScanTimingStages(
  records: readonly ScanTimingRecord[],
): ScanTimingStageSummary[] {
  return SCAN_TIMING_STAGES.flatMap((stage) => {
    const matching = records
      .map((record) => record.spans.filter((span) => span.stage === stage))
      .filter((spans) => spans.length);
    const stats = scanTimingStatistics(matching.map(scanTimingCoveredMs));
    return stats
      ? [
          {
            stage,
            ...stats,
            calls: matching.reduce((sum, spans) => sum + spans.length, 0),
          },
        ]
      : [];
  });
}

export function measureScanTiming<T>(
  timing: ScanTiming | undefined,
  stage: ScanTimingStage,
  work: () => T,
): T {
  return timing ? timing.measure(stage, work) : work();
}
