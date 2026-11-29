import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  LABEL_SHEET_TEMPLATE_FEATURE_FLAGS,
  LABEL_SHEET_TEMPLATE_IDS,
} from "@/lib/constants/label-sheets";
import type { LabelSheetTemplateId } from "@/lib/interfaces/label-sheets";
import type { FeatureFlagKey } from "@magic-vault/shared";

export function useAvailableLabelSheetTemplateIds(
  selectedTemplateId: LabelSheetTemplateId,
): readonly LabelSheetTemplateId[] {
  const enabledFlags: Partial<Record<FeatureFlagKey, boolean>> = {
    thermalRollLabels: useFeatureFlag("thermalRollLabels"),
  };
  return LABEL_SHEET_TEMPLATE_IDS.filter((templateId) => {
    const flag = LABEL_SHEET_TEMPLATE_FEATURE_FLAGS[templateId];
    return !flag || templateId === selectedTemplateId || enabledFlags[flag] === true;
  });
}
