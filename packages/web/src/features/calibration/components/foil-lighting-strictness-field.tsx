import { SliderField } from "@/components/slider-field";
import {
  colorShiftThresholdAtStrictness,
  formatColorShift,
  strictnessStepOf,
} from "@/features/calibration/lib/foil-lighting-calibration";
import { FOIL_LIGHTING_STRICTNESS_STEP_COUNT } from "@/lib/constants/calibration";
import {
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD,
} from "@magic-vault/shared";
import type { FoilLightingStrictnessFieldProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function FoilLightingStrictnessField({
  settings,
  evaluation,
  onChange,
}: FoilLightingStrictnessFieldProps) {
  const { t } = useTranslation("calibration");

  return (
    <SliderField
      label={t("foilLightingCalibration.strictness.label")}
      description={t("foilLightingCalibration.strictness.help")}
      valueLabel={t("foilLightingCalibration.strictness.value", {
        threshold: formatColorShift(settings.colorShiftThreshold),
      })}
      numberInput={{
        value: settings.colorShiftThreshold,
        min: FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
        max: FOIL_COLOR_SHIFT_SETTINGS_MAX_THRESHOLD,
        decimals: 3,
        onCommit: (colorShiftThreshold) => onChange({ ...settings, colorShiftThreshold }),
      }}
      min={0}
      max={FOIL_LIGHTING_STRICTNESS_STEP_COUNT}
      value={strictnessStepOf(settings.colorShiftThreshold)}
      onValueChange={(step) =>
        onChange({
          ...settings,
          colorShiftThreshold: colorShiftThresholdAtStrictness(step),
        })
      }
    >
      <p role="status" className="text-xs tabular-nums">
        {evaluation && evaluation.foilCardCount + evaluation.nonFoilCardCount > 0
          ? t("foilLightingCalibration.strictness.counts", {
              missed: evaluation.missedFoilCount,
              foilTotal: evaluation.foilCardCount,
              falseFoils: evaluation.falseFoilCount,
              nonFoilTotal: evaluation.nonFoilCardCount,
            })
          : t("foilLightingCalibration.strictness.notMeasured")}
      </p>
    </SliderField>
  );
}
