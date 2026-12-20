import { BrowserCameraSettingBadge } from "@/features/scanner/components/browser-camera-setting-badge";
import { InfoTooltip } from "@/components/info-tooltip";
import { SliderNumberInput } from "@/components/slider-number-input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import {
  exposureAtSliderPosition,
  exposureSliderPosition,
} from "@/features/scanner/lib/camera-image-controls";
import {
  CAMERA_EXPOSURE_SLIDER_STEPS,
  CAMERA_EXPOSURE_UNITS_PER_MILLISECOND,
} from "@/lib/constants/scanner";
import type { CameraImageControlProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function CameraImageControl({
  controlKey,
  className,
}: CameraImageControlProps) {
  const { t, i18n } = useTranslation("scanner");
  const { t: tCommon } = useTranslation("common");
  const labelId = useId();
  const autoLabelId = useId();
  const [draggedValue, setDraggedValue] = useState<number | null>(null);
  const { imageControlRanges, imageControlValues, changeImageControl } =
    useCameraContext();
  const range = imageControlRanges[controlKey];
  if (!range) return null;

  const value = imageControlValues[controlKey];
  const isAuto = value === null;
  const usesLogScale = controlKey === "exposure";
  const sliderValue = draggedValue ?? value ?? (range.min + range.max) / 2;
  const formattedValue = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 1,
  }).format(
    controlKey === "exposure"
      ? sliderValue / CAMERA_EXPOSURE_UNITS_PER_MILLISECOND
      : sliderValue,
  );
  const unitsPerTypedValue =
    controlKey === "exposure" ? CAMERA_EXPOSURE_UNITS_PER_MILLISECOND : 1;
  const valueText = t(`cameraImageControls.${controlKey}.value`, {
    value: formattedValue,
  });

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span id={labelId}>{t(`cameraImageControls.${controlKey}.label`)}</span>
          <InfoTooltip
            description={
              isAuto
                ? t(`cameraImageControls.${controlKey}.autoOnHelp`)
                : t(`cameraImageControls.${controlKey}.autoOffHelp`, {
                    value: valueText,
                  })
            }
          />
          <BrowserCameraSettingBadge />
        </span>
        <span className="flex items-center gap-3">
          <SliderNumberInput
            ariaLabelledBy={labelId}
            value={sliderValue / unitsPerTypedValue}
            min={range.min / unitsPerTypedValue}
            max={range.max / unitsPerTypedValue}
            decimals={controlKey === "exposure" ? 1 : 0}
            unit={
              controlKey === "exposure"
                ? tCommon("units.milliseconds")
                : tCommon("units.kelvin")
            }
            disabled={isAuto}
            onCommit={(typed) => changeImageControl(controlKey, typed * unitsPerTypedValue)}
          />
          <label className="flex items-center gap-1.5 text-xs text-foreground/70">
            <span id={autoLabelId}>{t("cameraFocus.auto")}</span>
            <Switch
              aria-labelledby={`${labelId} ${autoLabelId}`}
              checked={isAuto}
              onCheckedChange={(auto) =>
                changeImageControl(controlKey, auto ? "auto" : "lock")
              }
            />
          </label>
        </span>
      </div>
      <Slider
        aria-labelledby={labelId}
        getAriaValueText={() => valueText}
        min={usesLogScale ? 0 : range.min}
        max={usesLogScale ? CAMERA_EXPOSURE_SLIDER_STEPS : range.max}
        step={usesLogScale ? 1 : range.step || (range.max - range.min) / 100}
        value={usesLogScale ? exposureSliderPosition(sliderValue, range) : sliderValue}
        disabled={isAuto}
        onValueChange={(position) => {
          const next = usesLogScale ? exposureAtSliderPosition(position, range) : position;
          setDraggedValue(next);
          changeImageControl(controlKey, next);
        }}
        onValueCommitted={() => setDraggedValue(null)}
      />
    </div>
  );
}
