import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatSystemBenchmarkReport,
  measureSystemBenchmarkStage,
  medianMs,
  rateSystemBenchmarkStage,
  systemBenchmarkFindings,
  type SystemBenchmarkReport,
} from "@magic-vault/shared";

const fastBrowserReport: SystemBenchmarkReport = {
  measuredAt: "2026-11-30T12:00:00.000Z",
  device: {
    platform: "browser",
    logicalCores: 8,
    memoryGb: 8,
    inferenceBackend: "wasmThreaded",
    inferenceThreads: 4,
    isCrossOriginIsolated: true,
    hasWebGpuAdapter: false,
  },
  server: null,
  isServerSkippedForActiveScan: false,
  stages: [
    { stage: "detector", firstRunMs: 400, typicalMs: 20, runCount: 5 },
    { stage: "embedding", firstRunMs: 900, typicalMs: 60, runCount: 5 },
    { stage: "apiRoundTrip", firstRunMs: 50, typicalMs: 30, runCount: 5 },
  ],
};

test("the median ignores slow outliers", () => {
  assert.equal(medianMs([10, 12, 400]), 12);
  assert.equal(medianMs([10, 20, 30, 40]), 25);
  assert.equal(medianMs([]), 0);
});

test("a stage is timed once cold, then by the median of the timed runs", async () => {
  const clockReadings = [0, 500, 500, 510, 510, 530, 530, 545];
  const timing = await measureSystemBenchmarkStage(async () => undefined, {
    timedRuns: 3,
    now: () => clockReadings.shift() ?? 0,
  });
  assert.deepEqual(timing, { firstRunMs: 500, typicalMs: 15, runCount: 3 });
});

test("stages are rated against their own thresholds", () => {
  assert.equal(rateSystemBenchmarkStage("detector", 20), "fast");
  assert.equal(rateSystemBenchmarkStage("detector", 100), "typical");
  assert.equal(rateSystemBenchmarkStage("serverOcr", 1_000), "typical");
  assert.equal(rateSystemBenchmarkStage("embedding", 900), "slow");
});

test("a fast threaded browser only gets the all fast finding", () => {
  assert.deepEqual(
    systemBenchmarkFindings(fastBrowserReport).map((finding) => finding.key),
    ["allFast"],
  );
});

test("a slow single threaded browser explains why", () => {
  const keys = systemBenchmarkFindings({
    ...fastBrowserReport,
    device: {
      ...fastBrowserReport.device,
      logicalCores: 2,
      inferenceBackend: "wasmSingleThread",
      inferenceThreads: 1,
      isCrossOriginIsolated: false,
      hasWebGpuAdapter: true,
    },
    stages: [
      { stage: "embedding", firstRunMs: 9_000, typicalMs: 700, runCount: 5 },
    ],
  }).map((finding) => finding.key);
  assert.deepEqual(keys, [
    "webGpuAvailable",
    "singleThreadedWasm",
    "fewCores",
    "slowEmbedding",
    "slowFirstRun",
  ]);
});

test("a Pi host without a loaded card index says so", () => {
  const keys = systemBenchmarkFindings({
    ...fastBrowserReport,
    server: {
      logicalCores: 4,
      cpuModel: "Cortex-A76",
      memoryGb: 8,
      freeMemoryGb: 3,
      nodeVersion: "v26.0.0",
      arch: "arm64",
      loadedCardCount: 0,
    },
  }).map((finding) => finding.key);
  assert.deepEqual(keys, ["allFast", "serverIndexNotLoaded"]);
});

test("the copied report lists the device, every stage and the findings", () => {
  const text = formatSystemBenchmarkReport(fastBrowserReport);
  assert.match(text, /Inference: wasmThreaded, threads 4, cross-origin isolated yes/);
  assert.match(text, /embedding: typical 60 ms, first 900 ms, fast/);
  assert.match(text, /Findings: allFast$/);
});

test("a server skipped during a running scan explains why it has no timings", () => {
  const keys = systemBenchmarkFindings({
    ...fastBrowserReport,
    isServerSkippedForActiveScan: true,
  }).map((finding) => finding.key);
  assert.deepEqual(keys, ["allFast", "serverSkippedWhileScanning"]);
});
