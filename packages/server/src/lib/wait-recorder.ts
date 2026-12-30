import { createHistogram } from "node:perf_hooks";
import type { WaitRecorder } from "./interfaces/server-load";

export function createWaitRecorder(): WaitRecorder {
  const waitsInMicroseconds = createHistogram();
  let failedCount = 0;
  return {
    recordWait(waitMs) {
      waitsInMicroseconds.record(Math.max(1, Math.round(waitMs * 1_000)));
    },
    recordFailure() {
      failedCount += 1;
    },
    takeSummary() {
      const count = waitsInMicroseconds.count;
      const summary = {
        count,
        failedCount,
        p95Ms: count === 0 ? 0 : Math.round(waitsInMicroseconds.percentile(95) / 1_000),
        maxMs: count === 0 ? 0 : Math.round(waitsInMicroseconds.max / 1_000),
      };
      waitsInMicroseconds.reset();
      failedCount = 0;
      return summary;
    },
  };
}
