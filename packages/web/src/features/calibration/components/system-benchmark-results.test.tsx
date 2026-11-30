import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { SystemBenchmarkReport } from "@magic-vault/shared";
import { SystemBenchmarkResults } from "./system-benchmark-results";
import calibration from "@/locales/en/calibration.json";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values: Record<string, unknown> = {}) => {
      const lookup = (path: string) =>
        path.split(".").reduce<unknown>(
          (value, part) => (value as Record<string, unknown> | undefined)?.[part],
          calibration,
        );
      const plural = values.count === 1 ? "_one" : "_other";
      let text = (lookup(key) ?? lookup(`${key}${plural}`)) as string;
      for (const [name, value] of Object.entries(values)) {
        text = text.replaceAll(`{{${name}}}`, String(value));
      }
      return text;
    },
  }),
}));

const slowPiReport: SystemBenchmarkReport = {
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
  server: {
    logicalCores: 4,
    cpuModel: "Cortex-A72",
    memoryGb: 4,
    freeMemoryGb: 1.2,
    nodeVersion: "v26.0.0",
    arch: "arm64",
    loadedCardCount: 98_000,
  },
  isServerSkippedForActiveScan: false,
  stages: [
    { stage: "detector", firstRunMs: 400, typicalMs: 20, runCount: 5 },
    { stage: "embedding", firstRunMs: 900, typicalMs: 60, runCount: 5 },
    { stage: "apiRoundTrip", firstRunMs: 30, typicalMs: 12, runCount: 5 },
    { stage: "serverEmbedding", firstRunMs: 2_000, typicalMs: 650, runCount: 5 },
    { stage: "serverMatch", firstRunMs: 40, typicalMs: 25, runCount: 5 },
    { stage: "serverOcr", firstRunMs: 3_500, typicalMs: 1_100, runCount: 2 },
  ],
};

afterEach(cleanup);

it("shows every stage with its timings and a text rating", () => {
  render(<SystemBenchmarkResults report={slowPiReport} />);
  const serverRow = screen.getByText("Server card recognition").closest("tr");
  expect(serverRow).not.toBeNull();
  const row = within(serverRow as HTMLElement);
  expect(row.getByText("650 ms")).toBeTruthy();
  expect(row.getByText("2000 ms")).toBeTruthy();
  expect(row.getByText("Slow")).toBeTruthy();
  expect(screen.getAllByRole("row")).toHaveLength(7);
});

it("describes the device and the Pi host", () => {
  render(<SystemBenchmarkResults report={slowPiReport} />);
  expect(screen.getByText("Processor, 4 threads")).toBeTruthy();
  expect(screen.getByText("4 cores, Cortex-A72")).toBeTruthy();
  expect(screen.getByText("4 GB (1.2 GB free)")).toBeTruthy();
});

it("explains why the Pi host is slow", () => {
  render(<SystemBenchmarkResults report={slowPiReport} />);
  expect(screen.getByText("Server card recognition is slow")).toBeTruthy();
  expect(screen.queryByText("This system is fast enough for scanning")).toBeNull();
});
