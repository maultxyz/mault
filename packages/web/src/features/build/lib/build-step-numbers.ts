import type { BuildPhase } from "@/lib/interfaces/build";

export function buildStepNumbers(
  phases: readonly BuildPhase[],
): Record<string, string> {
  const numbers: Record<string, string> = {};
  phases.forEach((phase, phaseIndex) => {
    phase.steps.forEach((step, stepIndex) => {
      numbers[step.key] = `${phaseIndex + 1}.${stepIndex + 1}`;
    });
  });
  return numbers;
}
