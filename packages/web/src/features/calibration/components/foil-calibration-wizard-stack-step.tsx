import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { hasEnoughFoilCalibrationCards } from "@/features/calibration/lib/foil-calibration-wizard";
import { FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH } from "@/lib/constants/calibration";
import type { FoilCalibrationWizardStackStepProps } from "@/lib/interfaces/calibration";
import { FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH } from "@magic-vault/shared";
import { IconLoader2, IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FoilCalibrationWizardStackStep({
  finish,
  measuredCount,
  runningFinish,
  isStopRequested,
  canRun,
  statusText,
  failedStatus,
  skippedCount,
  onRun,
  onStop,
}: FoilCalibrationWizardStackStepProps) {
  const { t } = useTranslation("calibration");
  const isRunning = runningFinish === finish;
  const hasEnough = hasEnoughFoilCalibrationCards(measuredCount);

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
        <li>{t(`foilLightingCalibration.wizard.stack.${finish}.load`)}</li>
        <li>{t("foilLightingCalibration.wizard.stack.howItWorks")}</li>
        <li>{t(`foilLightingCalibration.wizard.stack.${finish}.afterwards`)}</li>
      </ol>

      <div className="flex flex-col gap-1.5">
        <Progress
          value={measuredCount}
          max={FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH}
          aria-label={t("foilLightingCalibration.wizard.stack.progressLabel")}
        />
        <p className="text-xs text-foreground/70 tabular-nums">
          {t("foilLightingCalibration.wizard.stack.progress", {
            count: measuredCount,
            suggested: FOIL_CALIBRATION_WIZARD_SUGGESTED_CARDS_PER_FINISH,
          })}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {isRunning ? (
          <Button
            type="button"
            variant="outline"
            disabled={isStopRequested}
            onClick={onStop}
          >
            {isStopRequested ? (
              <IconLoader2 className="animate-spin motion-reduce:animate-none" />
            ) : (
              <IconPlayerStop />
            )}
            {isStopRequested
              ? t("foilLightingCalibration.stopping")
              : t("foilLightingCalibration.stop")}
          </Button>
        ) : (
          <Button
            type="button"
            variant={hasEnough ? "outline" : "default"}
            disabled={!canRun || runningFinish !== null}
            onClick={() => onRun(finish)}
          >
            <IconPlayerPlay />
            {measuredCount > 0
              ? t("foilLightingCalibration.wizard.stack.runMore")
              : t("foilLightingCalibration.wizard.stack.run")}
          </Button>
        )}
      </div>

      <p role="status" className="text-xs text-foreground/70">
        {statusText}
      </p>
      {failedStatus && (
        <Callout variant="error">
          {t(`foilLightingCalibration.status.${failedStatus}`)}
        </Callout>
      )}
      {skippedCount > 0 && (
        <p className="text-xs text-foreground/70">
          {t("foilLightingCalibration.skippedCount", { count: skippedCount })}
        </p>
      )}
      {!isRunning && (
        <p className="text-sm text-foreground/70">
          {hasEnough
            ? t("foilLightingCalibration.wizard.stack.enough")
            : t("foilLightingCalibration.wizard.stack.needMore", {
                count: FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
              })}
        </p>
      )}
    </div>
  );
}
