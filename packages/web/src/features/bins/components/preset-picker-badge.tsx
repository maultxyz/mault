import { Badge } from "@/components/ui/badge";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SORTING_PASSES_FLAG } from "@/lib/constants/bins";
import type { PresetPickerItem } from "@/lib/interfaces/bins";
import { binSetMode } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PresetPickerBadge({ item }: { item: PresetPickerItem }) {
  const { t } = useTranslation("bins");
  const usesPasses = useFeatureFlag(SORTING_PASSES_FLAG);
  if (item.kind === "workflow") {
    return (
      <Badge variant="outline" className="shrink-0">
        {usesPasses
          ? t("passes.count", { count: item.workflow.steps.length })
          : t("presetWorkflows.badge")}
      </Badge>
    );
  }
  const mode = binSetMode(item.preset);
  if (mode === "rules") return null;
  return (
    <Badge variant="outline" className="shrink-0">
      {t(`presetSelector.modeBadges.${mode}`)}
    </Badge>
  );
}
