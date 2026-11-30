import os from "node:os";
import { performance } from "node:perf_hooks";
import {
  SYSTEM_BENCHMARK_OCR_TIMED_RUNS,
  SYSTEM_BENCHMARK_SYNTHETIC_CARD_HEIGHT,
  SYSTEM_BENCHMARK_SYNTHETIC_CARD_WIDTH,
  SYSTEM_BENCHMARK_TIMED_RUNS,
  measureSystemBenchmarkStage,
  type SystemBenchmarkServerResult,
  type SystemBenchmarkStageKey,
  type SystemBenchmarkStageResult,
} from "@magic-vault/shared";
import sharp from "sharp";
import { allLoadedCardMatchSegments } from "./card-match-index";
import {
  nearestCardFacesOffMainThread,
  normalizedEmbedding,
} from "./card-match-search";
import {
  CARD_MATCH_RUNNER_UP_SEARCH_LIMIT,
  MILO_EMBEDDING_DIM,
} from "./constants/card-search";
import {
  SYSTEM_BENCHMARK_BYTES_PER_GB,
  SYSTEM_BENCHMARK_OCR_TEXT_LINES,
} from "./constants/system-benchmark";
import { embedCardImage } from "./milo";
import { ocrPageLines } from "./ocr";

let runningBenchmark: Promise<SystemBenchmarkServerResult> | null = null;

function syntheticCardPhoto(): Promise<Buffer> {
  return sharp({
    create: {
      width: SYSTEM_BENCHMARK_SYNTHETIC_CARD_WIDTH,
      height: SYSTEM_BENCHMARK_SYNTHETIC_CARD_HEIGHT,
      channels: 3,
      background: "#808080",
      noise: { type: "gaussian", mean: 128, sigma: 40 },
    },
  })
    .jpeg()
    .toBuffer();
}

function syntheticTextPage(): Promise<Buffer> {
  const width = SYSTEM_BENCHMARK_SYNTHETIC_CARD_WIDTH;
  const height = SYSTEM_BENCHMARK_SYNTHETIC_CARD_HEIGHT;
  const lineHeight = Math.floor(height / (SYSTEM_BENCHMARK_OCR_TEXT_LINES + 1));
  const bars = Array.from({ length: SYSTEM_BENCHMARK_OCR_TEXT_LINES }, (_, line) => {
    const barWidth = Math.round(width * (0.45 + ((line * 37) % 40) / 100));
    const y = lineHeight * (line + 1) - 10;
    return `<rect x="24" y="${y}" width="${barWidth}" height="14" rx="3" fill="#202020"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#f4f1e8"/>${bars}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function randomQueryEmbedding(): Float32Array {
  return normalizedEmbedding(
    Array.from({ length: MILO_EMBEDDING_DIM }, () => Math.random() * 2 - 1),
  );
}

async function measureStage(
  stage: SystemBenchmarkStageKey,
  run: () => Promise<unknown>,
  timedRuns = SYSTEM_BENCHMARK_TIMED_RUNS,
): Promise<SystemBenchmarkStageResult> {
  const timing = await measureSystemBenchmarkStage(run, {
    timedRuns,
    now: () => performance.now(),
  });
  return { stage, ...timing };
}

function toGb(bytes: number): number {
  return Math.round((bytes / SYSTEM_BENCHMARK_BYTES_PER_GB) * 10) / 10;
}

async function measureServer(): Promise<SystemBenchmarkServerResult> {
  const [cardPhoto, textPage] = await Promise.all([
    syntheticCardPhoto(),
    syntheticTextPage(),
  ]);
  const segments = allLoadedCardMatchSegments();
  const stages: SystemBenchmarkStageResult[] = [
    await measureStage("serverEmbedding", () => embedCardImage(cardPhoto)),
  ];
  if (segments.length > 0) {
    stages.push(
      await measureStage("serverMatch", () =>
        nearestCardFacesOffMainThread(
          segments,
          randomQueryEmbedding(),
          CARD_MATCH_RUNNER_UP_SEARCH_LIMIT,
        ),
      ),
    );
  }
  stages.push(
    await measureStage(
      "serverOcr",
      () => ocrPageLines(textPage),
      SYSTEM_BENCHMARK_OCR_TIMED_RUNS,
    ),
  );
  const cpus = os.cpus();
  return {
    facts: {
      logicalCores: cpus.length,
      cpuModel: cpus[0]?.model.trim() || null,
      memoryGb: toGb(os.totalmem()),
      freeMemoryGb: toGb(os.freemem()),
      nodeVersion: process.version,
      arch: process.arch,
      loadedCardCount: segments.reduce(
        (count, segment) => count + segment.rowCount,
        0,
      ),
    },
    stages,
  };
}

export function runServerSystemBenchmark(): Promise<SystemBenchmarkServerResult> {
  runningBenchmark ??= measureServer().finally(() => {
    runningBenchmark = null;
  });
  return runningBenchmark;
}
