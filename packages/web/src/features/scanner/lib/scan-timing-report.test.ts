import { describe, it, expect } from "vitest";
import { ScanTiming, type ScanTimingRecord } from "@magic-vault/shared";
import { formatScanTimingDuration, scanTimingStageRows, scanTimingTextReport } from "./scan-timing-report";

describe("scan timing report", () => {
  it("merges overlapping OCR work, excludes feed-only stops, and downloads the readable table", () => {
    let record!: ScanTimingRecord;
    const timing = new ScanTiming("browser", "browser-capture", (value) => { record = value; }, () => 0);
    timing.metadata.scanId = "scan-1";
    timing.finish("matched");
    record.spans = [
      { stage: "ocrAndTextSearch", startMs: 0, durationMs: 1000, outcome: "ok" },
      { stage: "ocrAndTextSearch", startMs: 500, durationMs: 1000, outcome: "ok" },
    ];
    const stopped = { ...record, traceId: "stop", scanId: undefined, outcome: "stopped" };
    const rows = scanTimingStageRows([record, stopped], (key) => key);
    expect(rows).toEqual([["timing.stages.ocrAndTextSearch", 1, 2, "1.500 s", "1.500 s", "1.500 s"]]);
    const text = scanTimingTextReport([record], (key) => key);
    expect(text).toContain("1.500 s");
    expect(text).toContain("scan-1");
    expect(text).toContain("timing.outcomes.matched");
  });
  it("preserves sub-millisecond stages and missing sorter confirmations", () => {
    expect(formatScanTimingDuration(0.4)).toBe("0.4 ms");
    expect(formatScanTimingDuration(2667)).toBe("2.667 s");
    expect(formatScanTimingDuration(null)).toBe("-");
  });
});
