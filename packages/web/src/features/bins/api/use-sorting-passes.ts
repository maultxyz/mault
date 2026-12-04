import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SORTING_PASSES_FLAG } from "@/lib/constants/bins";
import type { SortingPasses } from "@/lib/interfaces/bins";
import {
  activeWorkflowStep,
  orderedWorkflowSteps,
  workflowForPreset,
} from "@magic-vault/shared";

export function useSortingPasses(): SortingPasses {
  const isEnabled = useFeatureFlag(SORTING_PASSES_FLAG);
  const { selectedSet } = useBinConfigs();
  const { workflows } = usePresetWorkflows();
  const workflow = isEnabled
    ? workflowForPreset(workflows, selectedSet?.guid)
    : null;
  const steps = workflow ? orderedWorkflowSteps(workflow) : [];
  const shownIndex = steps.findIndex(
    (step) => step.presetGuid === selectedSet?.guid,
  );
  return {
    isEnabled,
    workflow,
    steps,
    shownStep: steps[shownIndex] ?? null,
    shownNumber: shownIndex < 0 ? 1 : shownIndex + 1,
    runningStep: activeWorkflowStep(workflow),
  };
}
