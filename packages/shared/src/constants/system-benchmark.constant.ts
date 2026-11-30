import type {
  SystemBenchmarkStageKey,
  SystemBenchmarkStageThresholds,
} from "../interfaces/system-benchmark.interface";

export const SYSTEM_BENCHMARK_PATH = "/system-benchmark";

export const SYSTEM_BENCHMARK_TIMED_RUNS = 5;
export const SYSTEM_BENCHMARK_OCR_TIMED_RUNS = 2;

export const SYSTEM_BENCHMARK_FEW_CORES = 4;
export const SYSTEM_BENCHMARK_LOW_MEMORY_GB = 4;
export const SYSTEM_BENCHMARK_SLOW_FIRST_RUN_MS = 5_000;

export const SYSTEM_BENCHMARK_SYNTHETIC_CARD_WIDTH = 448;
export const SYSTEM_BENCHMARK_SYNTHETIC_CARD_HEIGHT = 626;

export const SYSTEM_BENCHMARK_DEVICE_STAGES: readonly SystemBenchmarkStageKey[] = [
  "detector",
  "embedding",
  "apiRoundTrip",
];

export const SYSTEM_BENCHMARK_THRESHOLDS: Record<
  SystemBenchmarkStageKey,
  SystemBenchmarkStageThresholds
> = {
  detector: { fastBelowMs: 40, slowAboveMs: 150 },
  embedding: { fastBelowMs: 80, slowAboveMs: 300 },
  apiRoundTrip: { fastBelowMs: 80, slowAboveMs: 300 },
  serverEmbedding: { fastBelowMs: 100, slowAboveMs: 400 },
  serverMatch: { fastBelowMs: 30, slowAboveMs: 150 },
  serverOcr: { fastBelowMs: 500, slowAboveMs: 2_000 },
};
