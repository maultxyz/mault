import { Button } from "@/components/ui/button";
import { FoilCalibrationWizardPrepareStep } from "@/features/calibration/components/foil-calibration-wizard-prepare-step";
import { FoilCalibrationWizardReviewStep } from "@/features/calibration/components/foil-calibration-wizard-review-step";
import { FoilCalibrationWizardStackStep } from "@/features/calibration/components/foil-calibration-wizard-stack-step";
import {
  firstIncompleteFoilCalibrationStep,
  hasEnoughFoilCalibrationCards,
} from "@/features/calibration/lib/foil-calibration-wizard";
import { FOIL_CALIBRATION_WIZARD_STEPS } from "@/lib/constants/calibration";
import type {
  FoilCalibrationWizardProps,
  FoilCalibrationWizardStep,
} from "@/lib/interfaces/calibration";
import { cn } from "@/lib/utils";
import { IconAdjustments, IconArrowLeft, IconArrowRight, IconCheck } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function FoilCalibrationWizard({
  readiness,
  counts,
  runningFinish,
  isStopRequested,
  canRun,
  statusText,
  failedStatus,
  recommendation,
  hasSharedCameraExposure,
  draft,
  onRun,
  onStop,
  onShowDetails,
}: FoilCalibrationWizardProps) {
  const { t } = useTranslation("calibration");
  const [step, setStep] = useState<FoilCalibrationWizardStep>(() =>
    firstIncompleteFoilCalibrationStep(readiness, counts),
  );
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasMovedRef = useRef(false);
  const stepIndex = FOIL_CALIBRATION_WIZARD_STEPS.indexOf(step);
  const isRunning = runningFinish !== null;

  useEffect(() => {
    if (!hasMovedRef.current) return;
    headingRef.current?.focus();
  }, [step]);

  const goTo = (next: FoilCalibrationWizardStep) => {
    hasMovedRef.current = true;
    setStep(next);
  };

  const canContinue =
    step === "prepare"
      ? readiness.every((check) => check.isMet)
      : step === "foil"
        ? hasEnoughFoilCalibrationCards(counts.foil)
        : step === "nonFoil"
          ? hasEnoughFoilCalibrationCards(counts.nonFoil)
          : false;
  const previousStep = FOIL_CALIBRATION_WIZARD_STEPS[stepIndex - 1];
  const nextStep = FOIL_CALIBRATION_WIZARD_STEPS[stepIndex + 1];

  return (
    <div className="flex flex-col gap-4">
      <ol
        aria-label={t("foilLightingCalibration.wizard.stepsLabel")}
        className="flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        {FOIL_CALIBRATION_WIZARD_STEPS.map((wizardStep, index) => {
          const isCurrent = index === stepIndex;
          const isDone = index < stepIndex;
          return (
            <li
              key={wizardStep}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 text-sm",
                isCurrent ? "font-medium text-foreground" : "text-foreground/70",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                  isCurrent && "bg-primary text-primary-foreground",
                  isDone && "bg-success-muted text-success-foreground",
                  !isCurrent && !isDone && "bg-foreground/6",
                )}
              >
                {isDone ? <IconCheck className="size-3.5" /> : index + 1}
              </span>
              <span>
                {t(`foilLightingCalibration.wizard.steps.${wizardStep}`)}
                {isDone && (
                  <span className="sr-only"> {t("foilLightingCalibration.wizard.stepDone")}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg bg-foreground/6 p-4 md:p-3">
        <h3
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-sm font-semibold outline-none"
        >
          {t(`foilLightingCalibration.wizard.headings.${step}`)}
        </h3>
        {step === "prepare" && <FoilCalibrationWizardPrepareStep readiness={readiness} />}
        {(step === "foil" || step === "nonFoil") && (
          <FoilCalibrationWizardStackStep
            finish={step}
            measuredCount={step === "foil" ? counts.foil : counts.nonFoil}
            runningFinish={runningFinish}
            isStopRequested={isStopRequested}
            canRun={canRun}
            statusText={statusText}
            failedStatus={failedStatus}
            skippedCount={counts.skipped}
            onRun={onRun}
            onStop={onStop}
          />
        )}
        {step === "review" && (
          <FoilCalibrationWizardReviewStep
            recommendation={recommendation}
            hasSharedCameraExposure={hasSharedCameraExposure}
            draft={draft}
            onAddCards={goTo}
            onShowDetails={onShowDetails}
          />
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap gap-1.5">
          {previousStep && (
            <Button
              type="button"
              variant="outline"
              disabled={isRunning}
              onClick={() => goTo(previousStep)}
            >
              <IconArrowLeft />
              {t("foilLightingCalibration.wizard.back")}
            </Button>
          )}
          {nextStep && (
            <Button
              type="button"
              disabled={!canContinue || isRunning}
              onClick={() => goTo(nextStep)}
            >
              {t("foilLightingCalibration.wizard.next")}
              <IconArrowRight />
            </Button>
          )}
        </div>
        {step !== "review" && (
          <Button type="button" variant="ghost" onClick={onShowDetails}>
            <IconAdjustments />
            {t("foilLightingCalibration.wizard.showDetails")}
          </Button>
        )}
      </div>
    </div>
  );
}
