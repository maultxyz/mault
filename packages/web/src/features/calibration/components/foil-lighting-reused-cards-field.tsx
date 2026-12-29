import { Switch } from "@/components/ui/switch";
import type { FoilLightingReusedCardsFieldProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function FoilLightingReusedCardsField({
  isIncluded,
  reusedCards,
  disabled,
  onIncludedChange,
}: FoilLightingReusedCardsFieldProps) {
  const { t } = useTranslation("calibration");
  const label = t("foilLightingCalibration.reusedCards.label");

  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center justify-between gap-3">
        <span className="text-sm">{label}</span>
        <Switch
          aria-label={label}
          checked={isIncluded}
          disabled={disabled}
          onCheckedChange={onIncludedChange}
        />
      </label>
      <p role="status" className="text-xs text-foreground/70 tabular-nums">
        {isIncluded &&
          t("foilLightingCalibration.reusedCards.used", {
            count: reusedCards.usedCount,
          })}
        {isIncluded && reusedCards.leftOutCount > 0 && (
          <>
            {" "}
            {t("foilLightingCalibration.reusedCards.leftOut", {
              count: reusedCards.leftOutCount,
            })}
          </>
        )}
      </p>
    </div>
  );
}
