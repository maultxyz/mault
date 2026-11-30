export type SystemBenchmarkStageKey =
  | "detector"
  | "embedding"
  | "apiRoundTrip"
  | "serverEmbedding"
  | "serverMatch"
  | "serverOcr";

export type SystemBenchmarkRating = "fast" | "typical" | "slow";

export type SystemBenchmarkInferenceBackend =
  | "webgpu"
  | "wasmThreaded"
  | "wasmSingleThread"
  | "nativeCpu";

export type SystemBenchmarkPlatform = "browser" | "ios" | "android";

export interface SystemBenchmarkTiming {
  firstRunMs: number;
  typicalMs: number;
  runCount: number;
}

export interface SystemBenchmarkStageResult extends SystemBenchmarkTiming {
  stage: SystemBenchmarkStageKey;
}

export interface SystemBenchmarkStageThresholds {
  fastBelowMs: number;
  slowAboveMs: number;
}

export interface SystemBenchmarkDeviceFacts {
  platform: SystemBenchmarkPlatform;
  logicalCores: number | null;
  memoryGb: number | null;
  inferenceBackend: SystemBenchmarkInferenceBackend;
  inferenceThreads: number | null;
  isCrossOriginIsolated: boolean | null;
  hasWebGpuAdapter: boolean | null;
}

export interface SystemBenchmarkServerFacts {
  logicalCores: number;
  cpuModel: string | null;
  memoryGb: number;
  freeMemoryGb: number;
  nodeVersion: string;
  arch: string;
  loadedCardCount: number;
}

export interface SystemBenchmarkServerResult {
  facts: SystemBenchmarkServerFacts;
  stages: SystemBenchmarkStageResult[];
}

export interface SystemBenchmarkServerResponse {
  success: boolean;
  data: SystemBenchmarkServerResult | null;
  isSkippedForActiveScan?: boolean;
}

export interface SystemBenchmarkReport {
  measuredAt: string;
  device: SystemBenchmarkDeviceFacts;
  server: SystemBenchmarkServerFacts | null;
  isServerSkippedForActiveScan: boolean;
  stages: SystemBenchmarkStageResult[];
}

export type SystemBenchmarkFindingKey =
  | "singleThreadedWasm"
  | "webGpuAvailable"
  | "webGpuActive"
  | "fewCores"
  | "lowMemory"
  | "slowDetector"
  | "slowEmbedding"
  | "slowNetwork"
  | "slowServerEmbedding"
  | "slowServerMatch"
  | "slowServerOcr"
  | "serverIndexNotLoaded"
  | "serverSkippedWhileScanning"
  | "slowFirstRun"
  | "allFast";

export type SystemBenchmarkFindingTone = "success" | "info" | "warning";

export interface SystemBenchmarkFinding {
  key: SystemBenchmarkFindingKey;
  tone: SystemBenchmarkFindingTone;
}

export interface SystemBenchmarkMeasureOptions {
  timedRuns: number;
  now: () => number;
}
