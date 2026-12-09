import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUnmatchedCardsInGrid } from "@/features/scanner/api/use-unmatched-cards-in-grid";
import type { UnmatchedCardsInGridSwitchProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function UnmatchedCardsInGridSwitch({
  size,
  className,
  labelClassName,
}: UnmatchedCardsInGridSwitchProps) {
  const { t } = useTranslation("scanner");
  const inGrid = useUnmatchedCardsInGrid();
  const switchId = useId();
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <Label htmlFor={switchId} className={cn("font-normal", labelClassName)}>
        {t("unmatchedCardsPanel.showInGrid")}
      </Label>
      <Switch
        id={switchId}
        size={size}
        checked={inGrid.isEnabled}
        disabled={inGrid.isLoading}
        onCheckedChange={inGrid.setEnabled}
      />
    </div>
  );
}
