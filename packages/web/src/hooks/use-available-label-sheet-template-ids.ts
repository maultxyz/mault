import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  availableLabelSheetTemplateIds,
  type LabelSheetTemplateId,
} from "@magic-vault/shared";

export function useAvailableLabelSheetTemplateIds(
  selectedTemplateId: LabelSheetTemplateId,
): readonly LabelSheetTemplateId[] {
  return availableLabelSheetTemplateIds(selectedTemplateId, {
    thermalRollLabels: useFeatureFlag("thermalRollLabels"),
  });
}
