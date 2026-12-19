import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFoilGlintCalibration } from "@/features/calibration/api/use-foil-glint-calibration";
import { useMirroredCanvas } from "@/features/calibration/api/use-mirrored-canvas";
import { FoilGlintCalibrationLog } from "@/features/calibration/components/foil-glint-calibration-log";
import { FoilGlintCalibrationResults } from "@/features/calibration/components/foil-glint-calibration-results";
import { FoilGlintCalibrationStack } from "@/features/calibration/components/foil-glint-calibration-stack";
import { FoilGlintExposurePicker } from "@/features/calibration/components/foil-glint-exposure-picker";
import { FoilGlintStrictnessField } from "@/features/calibration/components/foil-glint-strictness-field";
import { formatCameraExposure } from "@/features/calibration/lib/foil-glint-calibration";
import {
  FOIL_GLINT_CALIBRATION_FINISHES,
  FOIL_GLINT_FAILED_STATUSES,
} from "@/lib/constants/calibration";
import type { FoilGlintCalibrationProps } from "@/lib/interfaces/calibration";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  evaluateFoilGlintSettings,
  optimizeFoilGlintSettings,
} from "@magic-vault/shared";
import { IconRefresh } from "@tabler/icons-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintCalibration({
  canvasRef,
  drawCurrentFrame,
  canCapture,
  draft,
}: FoilGlintCalibrationProps) {
  const { t } = useTranslation("calibration");
  const [isConfirmingStartOver, setIsConfirmingStartOver] = useState(false);
  const livePreviewRef = useMirroredCanvas(canvasRef);
  const {
    sorter,
    isCameraExposureLocked,
    cards,
    setCardRemoved,
    samples,
    counts,
    cardNumberBeingMeasured,
    status,
    activeLighting,
    activeCameraExposure,
    cameraExposures,
    chosenCameraExposures,
    setChosenCameraExposures,
    isCardsLoaded,
    isCardsLoadFailed,
    reloadCards,
    isDeletingCards,
    detectionCameraExposureFor,
    runningFinish,
    isStopRequested,
    runStack,
    requestStop,
    startOver,
  } = useFoilGlintCalibration(
    canvasRef,
    drawCurrentFrame,
    draft.settings,
  );

  const isRunning = runningFinish !== null;
  const calculatedSamples = useDeferredValue(samples);
  const recommendation = useMemo(
    () => (isRunning ? null : optimizeFoilGlintSettings(calculatedSamples)),
    [calculatedSamples, isRunning],
  );
  const evaluationInUse = useMemo(() => {
    const cameraExposure = detectionCameraExposureFor(draft.settings);
    return draft.settings && cameraExposure !== null
      ? evaluateFoilGlintSettings(
          calculatedSamples,
          draft.settings,
          cameraExposure,
        )
      : null;
  }, [calculatedSamples, detectionCameraExposureFor, draft.settings]);
  const canRun =
    isCardsLoaded &&
    chosenCameraExposures.length > 0 &&
    canCapture &&
    sorter.isConnected &&
    sorter.isReady &&
    sorter.isFirmwareSupported &&
    isCameraExposureLocked;
  const hasFailed = FOIL_GLINT_FAILED_STATUSES.includes(status);
  const statusText =
    status === "measuring"
      ? t("foilLightingCalibration.status.measuring", {
          count: cardNumberBeingMeasured,
          lighting: activeLighting
            ? t(`foilLightingCalibration.lighting.${activeLighting}`)
            : "",
          exposure:
            activeCameraExposure === null
              ? ""
              : formatCameraExposure(activeCameraExposure),
        })
      : status === "feedingNextCard" ||
          status === "stackDone" ||
          status === "stackStopped" ||
          status === "hopperEmpty"
        ? t(`foilLightingCalibration.status.${status}`)
        : null;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-x-6">
        <div className="flex flex-col gap-4 md:gap-3 lg:sticky lg:top-14">
          <div className="relative mx-auto aspect-[2.5/3.5] w-[min(100%,calc(50dvh*5/7))] overflow-hidden rounded-lg bg-muted lg:w-[min(100%,calc(40dvh*5/7))]">
            <div
              role="img"
              aria-label={t("foilLightingCalibration.livePreviewLabel")}
              className="absolute inset-0"
            >
              <canvas
                ref={livePreviewRef}
                className="size-full object-cover"
              />
            </div>
            {!canCapture && (
              <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-foreground/70">
                {t("foilLightingCalibration.noCamera")}
              </p>
            )}
          </div>

          {!sorter.isConnected && (
            <Callout variant="warning">
              {t("foilLightingCalibration.notConnected")}
            </Callout>
          )}
          {sorter.isConnected && !sorter.isFirmwareSupported && (
            <Callout variant="warning">
              {t("foilLightingCalibration.needsFirmware", {
                version: FIRMWARE_FEATURE_MIN_VERSIONS.ledStrips,
              })}
            </Callout>
          )}
          {sorter.isConnected && !sorter.isReady && (
            <Callout variant="warning">
              {t("foilLightingCalibration.sorterNotReady")}
            </Callout>
          )}
          {isCameraExposureLocked && cameraExposures.length > 1 && (
            <FoilGlintExposurePicker
              cameraExposures={cameraExposures}
              chosenCameraExposures={chosenCameraExposures}
              disabled={isRunning}
              onChange={setChosenCameraExposures}
            />
          )}
          {canCapture && !isCameraExposureLocked && (
            <Callout variant="warning">
              {t("foilLightingCalibration.exposureNotLocked")}
            </Callout>
          )}

          {FOIL_GLINT_CALIBRATION_FINISHES.map((finish) => (
            <FoilGlintCalibrationStack
              key={finish}
              finish={finish}
              measuredCount={finish === "foil" ? counts.foil : counts.nonFoil}
              runningFinish={runningFinish}
              isStopRequested={isStopRequested}
              canRun={canRun}
              onRun={(runFinish) => void runStack(runFinish)}
              onStop={requestStop}
            />
          ))}

          <p role="status" className="text-xs text-foreground/70">
            {statusText}
          </p>
          {hasFailed && (
            <Callout variant="error">
              {t(`foilLightingCalibration.status.${status}`)}
            </Callout>
          )}
          {counts.skipped > 0 && (
            <p className="text-xs text-foreground/70">
              {t("foilLightingCalibration.skippedCount", {
                count: counts.skipped,
              })}
            </p>
          )}
          {(cards.length > 0 || counts.skipped > 0) && (
            <Button
              type="button"
              variant="ghost"
              className="self-start"
              disabled={isRunning || isDeletingCards}
              onClick={() => setIsConfirmingStartOver(true)}
            >
              <IconRefresh />
              {t("foilLightingCalibration.startOver")}
            </Button>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 md:gap-3">
          {isCardsLoadFailed && (
            <Callout
              variant="error"
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void reloadCards()}
                >
                  {t("foilLightingCalibration.retry")}
                </Button>
              }
            >
              {t("foilLightingCalibration.loadFailed")}
            </Callout>
          )}
          {!isCardsLoaded && !isCardsLoadFailed && (
            <div role="status">
              <span className="sr-only">
                {t("foilLightingCalibration.loading")}
              </span>
              <Skeleton className="h-40 w-full" />
            </div>
          )}
          {draft.isDirty && (
            <Callout variant="info">
              {t("foilLightingCalibration.unsavedNotice")}
            </Callout>
          )}
          {draft.settings && (
            <FoilGlintStrictnessField
              settings={draft.settings}
              evaluation={evaluationInUse}
              onChange={draft.setSettings}
            />
          )}
          {isCardsLoaded && !isRunning && (
            <FoilGlintCalibrationResults
              draft={draft}
              cards={cards}
              samples={calculatedSamples}
              recommendation={recommendation}
              detectionCameraExposureFor={detectionCameraExposureFor}
            />
          )}
          {cards.length > 0 && (
            <FoilGlintCalibrationLog
              cards={cards}
              recommendedSettings={recommendation?.settings ?? null}
              onRemovedChange={setCardRemoved}
            />
          )}
        </div>
      </div>
      <ConfirmDialog
        open={isConfirmingStartOver}
        onOpenChange={setIsConfirmingStartOver}
        title={t("foilLightingCalibration.startOverTitle")}
        description={t("foilLightingCalibration.startOverDescription")}
        confirmLabel={t("foilLightingCalibration.startOverConfirm")}
        cancelLabel={t("foilLightingCalibration.cancel")}
        destructive
        onConfirm={() => {
          setIsConfirmingStartOver(false);
          startOver();
        }}
      />
    </>
  );
}
