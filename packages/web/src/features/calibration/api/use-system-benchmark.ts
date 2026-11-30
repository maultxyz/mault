import { runBrowserSystemBenchmark } from "@/features/calibration/lib/system-benchmark";
import { setSystemBenchmarkRunning } from "@/features/calibration/lib/system-benchmark-activity";
import type { SystemBenchmarkStep } from "@/lib/interfaces/calibration";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

export function useSystemBenchmark() {
  const [currentStep, setCurrentStep] = useState<SystemBenchmarkStep | null>(null);
  const benchmark = useMutation({
    mutationFn: async () => {
      setSystemBenchmarkRunning(true);
      try {
        return await runBrowserSystemBenchmark({ onStep: setCurrentStep });
      } finally {
        setSystemBenchmarkRunning(false);
        setCurrentStep(null);
      }
    },
  });
  return {
    runBenchmark: () => benchmark.mutate(),
    isRunning: benchmark.isPending,
    hasFailed: benchmark.isError,
    currentStep,
    report: benchmark.data ?? null,
  };
}
