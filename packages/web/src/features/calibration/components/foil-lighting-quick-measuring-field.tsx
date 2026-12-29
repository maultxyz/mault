import { Switch } from "@/components/ui/switch";
import type { FoilLightingQuickMeasuringFieldProps } from "@/lib/interfaces/calibration";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingQuickMeasuringField({
  isQuick,
  disabled,
  onQuickChange,
}: FoilLightingQuickMeasuringFieldProps) {
  const { t } = useTranslation("calibration");
  const helpId = useId();
  const label = t("foilLightingCalibration.quickMeasuring.label");

  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center justify-between gap-3">
        <span className="text-sm">{label}</span>
        <Switch
          aria-label={label}
          aria-describedby={helpId}
          checked={isQuick}
          disabled={disabled}
          onCheckedChange={onQuickChange}
        />
      </label>
      <p id={helpId} className="text-xs text-foreground/70">
        {t("foilLightingCalibration.quickMeasuring.help")}
      </p>
    </div>
  );
}
