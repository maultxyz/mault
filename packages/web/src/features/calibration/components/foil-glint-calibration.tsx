import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { cn } from "@/lib/utils";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  evaluateFoilGlintSettings,
  optimizeFoilGlintSettings,
} from "@magic-vault/shared";
import { IconRefresh, IconTargetArrow } from "@tabler/icons-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintCalibration({
  canvasRef,
  drawCurrentFrame,
  canCapture,
  draft,
  className,
}: FoilGlintCalibrationProps) {
  const { t } = useTranslation("calibration");
  const [open, setOpen] = useState(false);
  const [isConfirmingStartOver, setIsConfirmingStartOver] = useState(false);
  const livePreviewRef = useMirroredCanvas(canvasRef, open);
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
    open,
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
  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) requestStop();
    setOpen(isOpen);
  };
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
      <Button
        type="button"
        variant="outline"
        className={cn("w-full", className)}
        onClick={() => setOpen(true)}
      >
        <IconTargetArrow />
        {t("foilLightingCalibration.heading")}
      </Button>
      <Dialog drawerOnMobile={false} open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("foilLightingCalibration.heading")}</DialogTitle>
            <DialogDescription>
              {t("foilLightingCalibration.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 md:flex-row md:gap-3">
            <div className="relative flex min-h-64 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted md:w-64">
              <div
                role="img"
                aria-label={t("foilLightingCalibration.livePreviewLabel")}
                className="w-full"
              >
                <canvas
                  ref={livePreviewRef}
                  className="max-h-[40dvh] w-full object-contain md:max-h-96"
                />
              </div>
              {!canCapture && (
                <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-foreground/70">
                  {t("foilLightingCalibration.noCamera")}
                </p>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-4 md:gap-3">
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
          </div>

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
          {draft.settings && (
            <FoilGlintStrictnessField
              settings={draft.settings}
              evaluation={evaluationInUse}
              onChange={draft.setSettings}
            />
          )}
          {cards.length > 0 && (
            <p className="text-xs text-foreground/70">
              {t("foilLightingCalibration.keptNotice")}
            </p>
          )}
          {cards.length > 0 && (
            <FoilGlintCalibrationLog
              cards={cards}
              recommendedSettings={recommendation?.settings ?? null}
              onRemovedChange={setCardRemoved}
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
          {draft.isDirty && (
            <Callout variant="info">
              {t("foilLightingCalibration.unsavedNotice")}
            </Callout>
          )}
        </DialogContent>
      </Dialog>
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
