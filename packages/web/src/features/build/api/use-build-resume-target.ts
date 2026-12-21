import { useBuildChecklist } from "@/features/build/api/use-build-checklist";
import { useBuildPhases } from "@/features/build/api/use-build-phases";
import { stepAnchorId } from "@/features/build/lib/anchors";
import { buildStepNumbers } from "@/features/build/lib/build-step-numbers";
import type { GuideResumeTarget } from "@/lib/interfaces/guide";
import { useMemo } from "react";

export function useBuildResumeTarget(): GuideResumeTarget | null {
  const phases = useBuildPhases();
  const { checked } = useBuildChecklist();

  return useMemo(() => {
    const steps = phases.flatMap((phase) => phase.steps);
    const hasStarted = steps.some((step) => checked[step.key]);
    const currentStep = steps.find((step) => !checked[step.key]);
    if (!hasStarted || !currentStep) return null;
    return {
      anchorId: stepAnchorId(currentStep.key),
      number: buildStepNumbers(phases)[currentStep.key],
      title: currentStep.title,
    };
  }, [phases, checked]);
}
