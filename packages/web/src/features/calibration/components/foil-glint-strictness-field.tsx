import { SliderField } from "@/components/slider-field";
import {
  formatGlintShare,
  glintShareThresholdAtStrictness,
  strictnessStepOf,
} from "@/features/calibration/lib/foil-glint-calibration";
import { FOIL_GLINT_STRICTNESS_STEP_COUNT } from "@/lib/constants/calibration";
import type { FoilGlintStrictnessFieldProps } from "@/lib/interfaces/calibration";
import { useTranslation } from "react-i18next";

export function FoilGlintStrictnessField({
  settings,
  evaluation,
  onChange,
}: FoilGlintStrictnessFieldProps) {
  const { t } = useTranslation("calibration");

  return (
    <SliderField
      label={t("foilLightingCalibration.strictness.label")}
      valueLabel={t("foilLightingCalibration.strictness.value", {
        threshold: formatGlintShare(settings.glintShareThreshold),
      })}
      min={0}
      max={FOIL_GLINT_STRICTNESS_STEP_COUNT}
      value={strictnessStepOf(settings.glintShareThreshold)}
      onValueChange={(step) =>
        onChange({
          ...settings,
          glintShareThreshold: glintShareThresholdAtStrictness(step),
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
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.strictness.help")}
      </p>
    </SliderField>
  );
}
