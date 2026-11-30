import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { runDeviceSystemBenchmark } from "@/features/calibration/lib/system-benchmark";
import type { SystemBenchmarkStep } from "@/lib/interfaces/calibration";

export function useSystemBenchmark() {
  const [currentStep, setCurrentStep] = useState<SystemBenchmarkStep | null>(null);
  const benchmark = useMutation({
    mutationFn: async () => {
      try {
        return await runDeviceSystemBenchmark({ onStep: setCurrentStep });
      } finally {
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
