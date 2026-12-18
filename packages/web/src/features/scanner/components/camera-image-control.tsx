import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { CAMERA_EXPOSURE_UNITS_PER_MILLISECOND } from "@/lib/constants/scanner";
import type { CameraImageControlProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function CameraImageControl({
  controlKey,
  className,
}: CameraImageControlProps) {
  const { t, i18n } = useTranslation("scanner");
  const labelId = useId();
  const { imageControlRanges, imageControlValues, changeImageControl } =
    useCameraContext();
  const range = imageControlRanges[controlKey];
  if (!range) return null;

  const value = imageControlValues[controlKey];
  const isAuto = value === null;
  const sliderValue = value ?? (range.min + range.max) / 2;
  const formattedValue = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 1,
  }).format(
    controlKey === "exposure"
      ? sliderValue / CAMERA_EXPOSURE_UNITS_PER_MILLISECOND
      : sliderValue,
  );
  const valueText = t(`cameraImageControls.${controlKey}.value`, {
    value: formattedValue,
  });

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label className="flex items-center justify-between gap-2">
        <span id={labelId} className="text-xs font-medium">
          {t(`cameraImageControls.${controlKey}.label`)}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-foreground/70">
          {t("cameraFocus.auto")}
          <Switch
            checked={isAuto}
            onCheckedChange={(auto) =>
              changeImageControl(controlKey, auto ? "auto" : "lock")
            }
          />
        </span>
      </label>
      <Slider
        aria-labelledby={labelId}
        getAriaValueText={() => valueText}
        min={range.min}
        max={range.max}
        step={range.step || (range.max - range.min) / 100}
        value={sliderValue}
        disabled={isAuto}
        onValueChange={(next) => changeImageControl(controlKey, next)}
      />
      <p className="text-2xs text-foreground/70">
        {isAuto
          ? t(`cameraImageControls.${controlKey}.autoOnHelp`)
          : t(`cameraImageControls.${controlKey}.autoOffHelp`, {
              value: valueText,
            })}
      </p>
    </div>
  );
}
