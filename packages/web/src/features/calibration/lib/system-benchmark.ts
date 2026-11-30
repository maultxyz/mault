import {
  pingPublicVersion,
  runServerSystemBenchmark,
} from "@/features/calibration/api/system-benchmark";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import { embedCanvas } from "@/features/scanner/lib/milo-client";
import { getEffectiveExecutionProvider } from "@/features/scanner/lib/onnx-runtime";
import {
  SYSTEM_BENCHMARK_DETECTOR_FRAME_HEIGHT,
  SYSTEM_BENCHMARK_DETECTOR_FRAME_WIDTH,
} from "@/lib/constants/calibration";
import { INFERENCE_WASM_MAX_THREADS } from "@/lib/constants/scanner";
import type { BrowserSystemBenchmarkOptions } from "@/lib/interfaces/calibration";
import {
  MILO_INPUT_SIZE,
  SYSTEM_BENCHMARK_TIMED_RUNS,
  measureSystemBenchmarkStage,
  type SystemBenchmarkDeviceFacts,
  type SystemBenchmarkReport,
  type SystemBenchmarkStageKey,
  type SystemBenchmarkStageResult,
} from "@magic-vault/shared";

function noiseCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get canvas context");
  const image = ctx.createImageData(width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = Math.random() * 255;
    image.data[i + 1] = Math.random() * 255;
    image.data[i + 2] = Math.random() * 255;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

async function hasWebGpuAdapter(): Promise<boolean> {
  if (!("gpu" in navigator)) return false;
  try {
    return !!(await navigator.gpu.requestAdapter());
  } catch {
    return false;
  }
}

async function browserDeviceFacts(): Promise<SystemBenchmarkDeviceFacts> {
  const logicalCores = navigator.hardwareConcurrency || null;
  const deviceMemory = Reflect.get(navigator, "deviceMemory");
  const isWebGpu = getEffectiveExecutionProvider() === "webgpu";
  const inferenceThreads = isWebGpu
    ? null
    : crossOriginIsolated
      ? Math.min(INFERENCE_WASM_MAX_THREADS, logicalCores ?? 1)
      : 1;
  return {
    platform: "browser",
    logicalCores,
    memoryGb: typeof deviceMemory === "number" ? deviceMemory : null,
    inferenceBackend: isWebGpu
      ? "webgpu"
      : inferenceThreads != null && inferenceThreads > 1
        ? "wasmThreaded"
        : "wasmSingleThread",
    inferenceThreads,
    isCrossOriginIsolated: crossOriginIsolated,
    hasWebGpuAdapter: await hasWebGpuAdapter(),
  };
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

export async function runBrowserSystemBenchmark({
  onStep,
}: BrowserSystemBenchmarkOptions): Promise<SystemBenchmarkReport> {
  const detectorFrame = noiseCanvas(
    SYSTEM_BENCHMARK_DETECTOR_FRAME_WIDTH,
    SYSTEM_BENCHMARK_DETECTOR_FRAME_HEIGHT,
  );
  const embeddingImage = noiseCanvas(MILO_INPUT_SIZE, MILO_INPUT_SIZE);
  onStep("detector");
  const detector = await measureStage("detector", () =>
    detectCardCorners(detectorFrame),
  );
  onStep("embedding");
  const embedding = await measureStage("embedding", () =>
    embedCanvas(embeddingImage),
  );
  onStep("apiRoundTrip");
  const apiRoundTrip = await measureStage("apiRoundTrip", pingPublicVersion);
  onStep("server");
  const { data: server, isSkippedForActiveScan } = await runServerSystemBenchmark();
  return {
    measuredAt: new Date().toISOString(),
    device: await browserDeviceFacts(),
    server: server?.facts ?? null,
    isServerSkippedForActiveScan: isSkippedForActiveScan === true,
    stages: [detector, embedding, apiRoundTrip, ...(server?.stages ?? [])],
  };
}
