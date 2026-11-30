import {
  CORNER_DETECTOR_INPUT_SIZE,
  MILO_INPUT_SIZE,
  SYSTEM_BENCHMARK_TIMED_RUNS,
  measureSystemBenchmarkStage,
  type RgbaImage,
  type SystemBenchmarkReport,
  type SystemBenchmarkStageKey,
  type SystemBenchmarkStageResult,
} from "@magic-vault/shared";
import { Platform } from "react-native";
import { pingPublicVersion, runServerSystemBenchmark } from "@/features/calibration/api/system-benchmark";
import { embedCard, runCornerDetector } from "@/features/scanner/lib/inference";
import type { DeviceSystemBenchmarkOptions } from "@/lib/interfaces/calibration";

function noiseImage(size: number): RgbaImage {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.random() * 255;
    data[i + 1] = Math.random() * 255;
    data[i + 2] = Math.random() * 255;
    data[i + 3] = 255;
  }
  return { width: size, height: size, data };
}

async function measureStage(
  stage: SystemBenchmarkStageKey,
  run: () => Promise<unknown>,
): Promise<SystemBenchmarkStageResult> {
  const timing = await measureSystemBenchmarkStage(run, {
    timedRuns: SYSTEM_BENCHMARK_TIMED_RUNS,
    now: () => performance.now(),
  });
  return { stage, ...timing };
}

export async function runDeviceSystemBenchmark({ onStep }: DeviceSystemBenchmarkOptions): Promise<SystemBenchmarkReport> {
  const detectorInput = noiseImage(CORNER_DETECTOR_INPUT_SIZE);
  const embeddingInput = noiseImage(MILO_INPUT_SIZE);
  onStep("detector");
  const detector = await measureStage("detector", () => runCornerDetector(detectorInput));
  onStep("embedding");
  const embedding = await measureStage("embedding", () => embedCard(embeddingInput));
  onStep("apiRoundTrip");
  const apiRoundTrip = await measureStage("apiRoundTrip", pingPublicVersion);
  onStep("server");
  const { data: server, isSkippedForActiveScan } = await runServerSystemBenchmark();
  return {
    measuredAt: new Date().toISOString(),
    device: {
      platform: Platform.OS === "ios" ? "ios" : "android",
      logicalCores: null,
      memoryGb: null,
      inferenceBackend: "nativeCpu",
      inferenceThreads: null,
      isCrossOriginIsolated: null,
      hasWebGpuAdapter: null,
    },
    server: server?.facts ?? null,
    isServerSkippedForActiveScan: isSkippedForActiveScan === true,
    stages: [detector, embedding, apiRoundTrip, ...(server?.stages ?? [])],
  };
}
