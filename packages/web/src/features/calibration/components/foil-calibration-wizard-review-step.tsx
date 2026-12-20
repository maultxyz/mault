import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { areSameFoilLightingSettings } from "@/features/calibration/lib/foil-lighting-calibration";
import type { FoilCalibrationWizardReviewStepProps } from "@/lib/interfaces/calibration";
import { FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH } from "@magic-vault/shared";
import { IconAdjustments, IconPlus, IconSparkles } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FoilCalibrationWizardReviewStep({
  recommendation,
  hasSharedCameraExposure,
  draft,
  onAddCards,
  onShowDetails,
}: FoilCalibrationWizardReviewStepProps) {
  const { t } = useTranslation("calibration");

  if (!recommendation) {
    return (
      <Callout>
        {hasSharedCameraExposure
          ? t("foilLightingCalibration.needMoreCards", {
              count: FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
            })
          : t("foilLightingCalibration.noSharedExposure")}
      </Callout>
    );
  }

  const { evaluation } = recommendation;
  const caughtCount = evaluation.foilCardCount - evaluation.missedFoilCount;
  const hasMistakes = evaluation.missedFoilCount + evaluation.falseFoilCount > 0;
  const isRecommendationApplied =
    draft.settings !== null && areSameFoilLightingSettings(draft.settings, recommendation.settings);

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1.5 text-sm">
        <li>
          {t("foilLightingCalibration.wizard.review.caught", {
            caught: caughtCount,
            count: evaluation.foilCardCount,
          })}
        </li>
        <li>
          {t("foilLightingCalibration.wizard.review.falseFoils", {
            falseFoils: evaluation.falseFoilCount,
            count: evaluation.nonFoilCardCount,
          })}
        </li>
      </ul>

      {hasMistakes ? (
        <Callout
          variant="warning"
          action={
            <div className="flex flex-wrap gap-1.5">
              {evaluation.missedFoilCount > 0 && (
                <Button type="button" variant="outline" onClick={() => onAddCards("foil")}>
                  <IconPlus />
                  {t("foilLightingCalibration.wizard.review.addFoil")}
                </Button>
              )}
              {evaluation.falseFoilCount > 0 && (
                <Button type="button" variant="outline" onClick={() => onAddCards("nonFoil")}>
                  <IconPlus />
                  {t("foilLightingCalibration.wizard.review.addNonFoil")}
                </Button>
              )}
            </div>
          }
        >
          {t("foilLightingCalibration.wizard.review.imperfect")}
        </Callout>
      ) : (
        <p className="text-sm text-foreground/70">
          {t("foilLightingCalibration.wizard.review.perfect")}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          disabled={isRecommendationApplied}
          onClick={() => draft.setSettings(recommendation.settings)}
        >
          <IconSparkles />
          {isRecommendationApplied
            ? t("foilLightingCalibration.recommendationInUse")
            : t("foilLightingCalibration.wizard.review.apply")}
        </Button>
        <Button type="button" variant="ghost" onClick={onShowDetails}>
          <IconAdjustments />
          {t("foilLightingCalibration.wizard.showDetails")}
        </Button>
      </div>

      {isRecommendationApplied && (
        <Callout variant={draft.isDirty ? "info" : "success"}>
          {draft.isDirty
            ? t("foilLightingCalibration.wizard.review.applied")
            : t("foilLightingCalibration.wizard.review.inUse")}
        </Callout>
      )}
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.wizard.review.tune")}
      </p>
    </div>
  );
}
