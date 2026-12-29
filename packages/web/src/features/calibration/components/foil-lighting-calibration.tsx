import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkingGlow } from "@/components/working-glow";
import { useFoilLightingCalibration } from "@/features/calibration/api/use-foil-lighting-calibration";
import { useMirroredCanvas } from "@/features/calibration/api/use-mirrored-canvas";
import { FoilCalibrationWizard } from "@/features/calibration/components/foil-calibration-wizard";
import { FoilColorShiftMapPreview } from "@/features/calibration/components/foil-color-shift-map-preview";
import { FoilLightingCalibrationLog } from "@/features/calibration/components/foil-lighting-calibration-log";
import { FoilLightingCalibrationResults } from "@/features/calibration/components/foil-lighting-calibration-results";
import { FoilLightingCalibrationStack } from "@/features/calibration/components/foil-lighting-calibration-stack";
import { FoilLightingExposurePicker } from "@/features/calibration/components/foil-lighting-exposure-picker";
import { FoilLightingGameSelect } from "@/features/calibration/components/foil-lighting-game-select";
import { FoilLightingQuickMeasuringField } from "@/features/calibration/components/foil-lighting-quick-measuring-field";
import { FoilRepeatCheck } from "@/features/calibration/components/foil-repeat-check";
import { FoilLightingReusedCardsField } from "@/features/calibration/components/foil-lighting-reused-cards-field";
import { FoilLightingStrictnessField } from "@/features/calibration/components/foil-lighting-strictness-field";
import { foilCalibrationReadinessChecks } from "@/features/calibration/lib/foil-calibration-wizard";
import { formatCameraExposure } from "@/features/calibration/lib/foil-lighting-calibration";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  FOIL_LIGHTING_CALIBRATION_FINISHES,
  FOIL_LIGHTING_FAILED_STATUSES,
} from "@/lib/constants/calibration";
import type { FoilCalibrationView, FoilLightingCalibrationProps } from "@/lib/interfaces/calibration";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT,
  FOIL_LIGHTING_CALIBRATION_NARROWING_CARDS_PER_FINISH,
  evaluateFoilColorShiftSettings,
  foilLightingSharedCameraExposures,
  optimizeFoilColorShiftSettings,
} from "@magic-vault/shared";
import { IconListCheck, IconRefresh } from "@tabler/icons-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingCalibration({
  canvasRef,
  drawCurrentFrame,
  canCapture,
  draft,
}: FoilLightingCalibrationProps) {
  const { t, i18n } = useTranslation("calibration");
  const [isConfirmingStartOver, setIsConfirmingStartOver] = useState(false);
  const isWizardEnabled = useFeatureFlag("foilCalibrationWizard");
  const showsColorShiftMap = useFeatureFlag("foilColorShiftMap");
  const isCalibratedByGame = useFeatureFlag("foilLightingCalibrationByGame");
  const [chosenView, setChosenView] = useState<FoilCalibrationView | null>(null);
  const livePreviewRef = useMirroredCanvas(canvasRef);
  const {
    sorter,
    isCameraExposureLocked,
    isWhiteBalanceSteady,
    optimizeOptions,
    canMeasureQuickly,
    isQuickMeasuring,
    setIsQuickMeasuring,
    canCheckRepeats,
    isCheckingRepeats,
    repeatReadingsByCard,
    runRepeatCheck,
    startNextRepeatCard,
    clearRepeatReadings,
    cards,
    setCardRemoved,
    samples,
    counts,
    cardNumberBeingMeasured,
    colorShiftMapPreview,
    status,
    activeLighting,
    activeCameraExposure,
    cameraExposures,
    chosenCameraExposures,
    isChoosingCameraExposures,
    narrowedCameraExposures,
    setChosenCameraExposures,
    hasOwnCards,
    hasReusableCards,
    includesReusedCards,
    setIncludesReusedCards,
    reusedCards,
    outdatedCardCount,
    isCardsLoaded,
    isCardsLoadFailed,
    reloadCards,
    isDeletingCards,
    detectionCameraExposureFor,
    runningFinish,
    isStopRequested,
    runStack,
    requestStop,
    forgetRun,
    startOver,
  } = useFoilLightingCalibration(
    canvasRef,
    drawCurrentFrame,
    draft.settingsInUse,
    draft.gameKey,
  );

  const isRunning = runningFinish !== null || isCheckingRepeats;
  const calculatedSamples = useDeferredValue(samples);
  const recommendation = useMemo(
    () =>
      isRunning
        ? null
        : optimizeFoilColorShiftSettings(calculatedSamples, optimizeOptions),
    [calculatedSamples, isRunning, optimizeOptions],
  );
  const evaluationInUse = useMemo(() => {
    const cameraExposure = detectionCameraExposureFor(draft.settings);
    return draft.settings && cameraExposure !== null
      ? evaluateFoilColorShiftSettings(
          calculatedSamples,
          draft.settings,
          cameraExposure,
        )
      : null;
  }, [calculatedSamples, detectionCameraExposureFor, draft.settings]);
  const canRun =
    isCardsLoaded &&
    !isCheckingRepeats &&
    isWhiteBalanceSteady &&
    chosenCameraExposures.length > 0 &&
    canCapture &&
    sorter.isConnected &&
    sorter.isReady &&
    sorter.isFirmwareSupported &&
    isCameraExposureLocked;
  const hasFailed = FOIL_LIGHTING_FAILED_STATUSES.includes(status);
  const view: FoilCalibrationView = isWizardEnabled ? (chosenView ?? "wizard") : "details";
  const readiness = foilCalibrationReadinessChecks({
    canCapture,
    isCameraExposureLocked,
    isWhiteBalanceSteady,
    isSorterConnected: sorter.isConnected,
    isFirmwareSupported: sorter.isFirmwareSupported,
    isSorterReady: sorter.isReady,
  });
  const hasSharedCameraExposure =
    calculatedSamples.length === 0 ||
    foilLightingSharedCameraExposures(calculatedSamples).length > 0;
  const statusText =
    status === "measuring" && !isCheckingRepeats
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
  const exposureText =
    !isChoosingCameraExposures ||
    isQuickMeasuring ||
    cameraExposures.length <= FOIL_LIGHTING_CALIBRATION_NARROWED_EXPOSURE_COUNT
      ? null
      : narrowedCameraExposures.length > 0
        ? t("foilLightingCalibration.narrowing.narrowed", {
            exposures: new Intl.ListFormat(i18n.language).format(
              narrowedCameraExposures.map(formatCameraExposure),
            ),
          })
        : t("foilLightingCalibration.narrowing.measuringAll", {
            count: FOIL_LIGHTING_CALIBRATION_NARROWING_CARDS_PER_FINISH,
          });

  return (
    <>
      <WorkingGlow isActive={isRunning} coversScrollArea className="-mb-4" />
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

          {isCardsLoaded && isCameraExposureLocked && exposureText && (
            <p role="status" className="text-xs text-foreground/70">
              {exposureText}
            </p>
          )}

          {view === "details" && (
            <>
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
                <FoilLightingExposurePicker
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

              {canCapture && !isWhiteBalanceSteady && (
                <Callout variant="warning">
                  {t("foilLightingCalibration.whiteBalanceNotLocked")}
                </Callout>
              )}

              {FOIL_LIGHTING_CALIBRATION_FINISHES.map((finish) => (
                <FoilLightingCalibrationStack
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
              {(hasOwnCards || counts.skipped > 0) && (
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
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4 md:gap-3">
          {isCalibratedByGame && (
            <FoilLightingGameSelect
              draft={draft}
              disabled={isRunning || isDeletingCards}
              onGameKeyChange={(gameKey) => {
                forgetRun();
                draft.setGameKey(gameKey);
              }}
            />
          )}
          {isCalibratedByGame && hasReusableCards && (
            <FoilLightingReusedCardsField
              isIncluded={includesReusedCards}
              reusedCards={reusedCards}
              disabled={isRunning}
              onIncludedChange={setIncludesReusedCards}
            />
          )}
          {canMeasureQuickly && (
            <FoilLightingQuickMeasuringField
              isQuick={isQuickMeasuring}
              disabled={isRunning}
              onQuickChange={setIsQuickMeasuring}
            />
          )}
          {outdatedCardCount > 0 && (
            <Callout>
              {t("foilLightingCalibration.outdatedCards", {
                count: outdatedCardCount,
              })}
            </Callout>
          )}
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
          {view === "wizard" && isCardsLoaded && (
            <FoilCalibrationWizard
              key={draft.gameKey}
              readiness={readiness}
              counts={counts}
              runningFinish={runningFinish}
              isStopRequested={isStopRequested}
              canRun={canRun}
              statusText={statusText}
              failedStatus={hasFailed ? status : null}
              recommendation={recommendation}
              hasSharedCameraExposure={hasSharedCameraExposure}
              draft={draft}
              onRun={(runFinish) => void runStack(runFinish)}
              onStop={requestStop}
              onShowDetails={() => setChosenView("details")}
            />
          )}
          {showsColorShiftMap && colorShiftMapPreview && (
            <FoilColorShiftMapPreview preview={colorShiftMapPreview} />
          )}
          {view === "details" && (
            <>
              {isWizardEnabled && (
                <Button
                  type="button"
                  variant="outline"
                  className="self-start"
                  disabled={isRunning}
                  onClick={() => setChosenView("wizard")}
                >
                  <IconListCheck />
                  {t("foilLightingCalibration.wizard.showWizard")}
                </Button>
              )}
              {draft.isDirty && (
                <Callout variant="info">
                  {t("foilLightingCalibration.unsavedNotice")}
                </Callout>
              )}
              {draft.settings && (
                <FoilLightingStrictnessField
                  settings={draft.settings}
                  evaluation={evaluationInUse}
                  onChange={draft.setSettings}
                />
              )}
              {canCheckRepeats && draft.settings && (
                <FoilRepeatCheck
                  readingsByCard={repeatReadingsByCard}
                  settings={draft.settings}
                  isMeasuring={isCheckingRepeats}
                  canRun={canRun && !isRunning}
                  onMeasure={() => void runRepeatCheck()}
                  onNextCard={startNextRepeatCard}
                  onClear={clearRepeatReadings}
                  onUseSpread={(readingSpread) => {
                    if (draft.settings)
                      draft.setSettings({ ...draft.settings, readingSpread });
                  }}
                />
              )}
              {isCardsLoaded && !isRunning && (
                <FoilLightingCalibrationResults
                  draft={draft}
                  cards={cards}
                  samples={calculatedSamples}
                  recommendation={recommendation}
                  detectionCameraExposureFor={detectionCameraExposureFor}
                />
              )}
              {cards.length > 0 && (
                <FoilLightingCalibrationLog
                  showsGames={draft.gameKey === null}
                  showsColorShiftMaps={showsColorShiftMap}
                  cards={cards}
                  recommendedSettings={recommendation?.settings ?? null}
                  onRemovedChange={setCardRemoved}
                />
              )}
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={isConfirmingStartOver}
        onOpenChange={setIsConfirmingStartOver}
        title={t("foilLightingCalibration.startOverTitle")}
        description={t(
          isCalibratedByGame
            ? "foilLightingCalibration.byGame.startOverDescription"
            : "foilLightingCalibration.startOverDescription",
        )}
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
