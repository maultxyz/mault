import {
  SYSTEM_BENCHMARK_FEW_CORES,
  SYSTEM_BENCHMARK_LOW_MEMORY_GB,
  SYSTEM_BENCHMARK_SLOW_FIRST_RUN_MS,
  SYSTEM_BENCHMARK_THRESHOLDS,
} from "./constants/system-benchmark.constant";
import type {
  SystemBenchmarkFinding,
  SystemBenchmarkFindingKey,
  SystemBenchmarkMeasureOptions,
  SystemBenchmarkRating,
  SystemBenchmarkReport,
  SystemBenchmarkStageKey,
  SystemBenchmarkStageResult,
  SystemBenchmarkTiming,
} from "./interfaces/system-benchmark.interface";

const SLOW_STAGE_FINDINGS: Record<SystemBenchmarkStageKey, SystemBenchmarkFindingKey> = {
  detector: "slowDetector",
  embedding: "slowEmbedding",
  apiRoundTrip: "slowNetwork",
  serverEmbedding: "slowServerEmbedding",
  serverMatch: "slowServerMatch",
  serverOcr: "slowServerOcr",
};

export function medianMs(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

export async function measureSystemBenchmarkStage(
  run: () => Promise<unknown>,
  { timedRuns, now }: SystemBenchmarkMeasureOptions,
): Promise<SystemBenchmarkTiming> {
  const firstRunStartedAt = now();
  await run();
  const firstRunMs = now() - firstRunStartedAt;
  const durations: number[] = [];
  for (let runIndex = 0; runIndex < timedRuns; runIndex++) {
    const startedAt = now();
    await run();
    durations.push(now() - startedAt);
  }
  return {
    firstRunMs: Math.round(firstRunMs),
    typicalMs: Math.round(medianMs(durations)),
    runCount: timedRuns,
  };
}

export function rateSystemBenchmarkStage(
  stage: SystemBenchmarkStageKey,
  typicalMs: number,
): SystemBenchmarkRating {
  const { fastBelowMs, slowAboveMs } = SYSTEM_BENCHMARK_THRESHOLDS[stage];
  if (typicalMs < fastBelowMs) return "fast";
  if (typicalMs > slowAboveMs) return "slow";
  return "typical";
}

export function systemBenchmarkFindings(
  report: SystemBenchmarkReport,
): SystemBenchmarkFinding[] {
  const { device, server, stages } = report;
  const findings: SystemBenchmarkFinding[] = [];
  if (device.inferenceBackend === "webgpu") {
    findings.push({ key: "webGpuActive", tone: "success" });
  } else if (device.hasWebGpuAdapter) {
    findings.push({ key: "webGpuAvailable", tone: "info" });
  }
  if (device.inferenceBackend === "wasmSingleThread") {
    findings.push({ key: "singleThreadedWasm", tone: "warning" });
  }
  if (device.logicalCores != null && device.logicalCores < SYSTEM_BENCHMARK_FEW_CORES) {
    findings.push({ key: "fewCores", tone: "warning" });
  }
  if (device.memoryGb != null && device.memoryGb < SYSTEM_BENCHMARK_LOW_MEMORY_GB) {
    findings.push({ key: "lowMemory", tone: "warning" });
  }
  for (const stage of stages) {
    if (rateSystemBenchmarkStage(stage.stage, stage.typicalMs) === "slow") {
      findings.push({ key: SLOW_STAGE_FINDINGS[stage.stage], tone: "warning" });
    }
  }
  if (report.isServerSkippedForActiveScan) {
    findings.push({ key: "serverSkippedWhileScanning", tone: "info" });
  }
  if (server && server.loadedCardCount === 0) {
    findings.push({ key: "serverIndexNotLoaded", tone: "info" });
  }
  if (stages.some((stage) => stage.firstRunMs > SYSTEM_BENCHMARK_SLOW_FIRST_RUN_MS)) {
    findings.push({ key: "slowFirstRun", tone: "info" });
  }
  if (!findings.some((finding) => finding.tone === "warning")) {
    findings.unshift({ key: "allFast", tone: "success" });
  }
  return findings;
}

function yesNo(value: boolean | null): string {
  return value == null ? "unknown" : value ? "yes" : "no";
}

function stageLine(stage: SystemBenchmarkStageResult): string {
  return `${stage.stage}: typical ${stage.typicalMs} ms, first ${stage.firstRunMs} ms, ${rateSystemBenchmarkStage(stage.stage, stage.typicalMs)}`;
}

export function formatSystemBenchmarkReport(report: SystemBenchmarkReport): string {
  const { device, server } = report;
  const lines = [
    `Mault system benchmark (${report.measuredAt})`,
    `Device: ${device.platform}, cores ${device.logicalCores ?? "unknown"}, memory ${device.memoryGb != null ? `${device.memoryGb} GB` : "unknown"}`,
    `Inference: ${device.inferenceBackend}, threads ${device.inferenceThreads ?? "unknown"}, cross-origin isolated ${yesNo(device.isCrossOriginIsolated)}, WebGPU adapter ${yesNo(device.hasWebGpuAdapter)}`,
  ];
  if (server) {
    lines.push(
      `Server: cores ${server.logicalCores}${server.cpuModel ? ` (${server.cpuModel})` : ""}, memory ${server.memoryGb} GB (${server.freeMemoryGb} GB free), Node ${server.nodeVersion} ${server.arch}, cards loaded ${server.loadedCardCount}`,
    );
  }
  lines.push(...report.stages.map(stageLine));
  const findingKeys = systemBenchmarkFindings(report).map((finding) => finding.key);
  lines.push(`Findings: ${findingKeys.join(", ")}`);
  return lines.join("\n");
}
