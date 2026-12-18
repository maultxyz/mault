import { useDevice } from "@/features/calibration/api/use-device";
import { useFoilGlintCalibrationCards } from "@/features/calibration/api/use-foil-glint-calibration-cards";
import { useFoilGlintSorter } from "@/features/calibration/api/use-foil-glint-sorter";
import { measureFoilGlintCard } from "@/features/calibration/lib/foil-glint-calibration";
import { runFoilGlintStack } from "@/features/calibration/lib/foil-glint-stack";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import {
  applyTrackImageControl,
  clampToCameraRange,
  trackImageControlRange,
} from "@/features/scanner/lib/camera-image-controls";
import { encodeImageAsJpeg } from "@/features/scanner/lib/encode-image-data";
import {
  FOIL_GLINT_CALIBRATION_THUMBNAIL_QUALITY,
  FOIL_GLINT_CALIBRATION_THUMBNAIL_WIDTH,
} from "@/lib/constants/calibration";
import { delay } from "@/lib/delay";
import type {
  FoilGlintCalibrationCounts,
  FoilGlintCalibrationFinish,
  FoilGlintCalibrationStatus,
} from "@/lib/interfaces/calibration";
import {
  FOIL_GLINT_CALIBRATION_CAMERA_EXPOSURES,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  foilGlintDetectionCameraExposure,
  foilGlintSharedCameraExposures,
  ledUpdatesToRestore,
  type FoilGlintDetectionSettings,
  type FoilGlintKey,
} from "@magic-vault/shared";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

export function useFoilGlintCalibration(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  drawCurrentFrame: () => void,
  detectionSettings: FoilGlintDetectionSettings | null,
  isOpen: boolean,
) {
  const sorter = useFoilGlintSorter();
  const device = useDevice();
  const ledBrightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const { stream, imageControlValues } = useCameraContext();
  const scanCameraExposure = imageControlValues.exposure;
  const keptCards = useFoilGlintCalibrationCards(isOpen);
  const { cards, saveCard } = keptCards;
  const samples = useMemo(() => cards.filter((card) => !card.isRemoved), [cards]);
  const [pickedCameraExposures, setPickedCameraExposures] = useState<
    number[] | null
  >(null);
  const [cardNumberBeingMeasured, setCardNumberBeingMeasured] = useState(1);
  const lastCardNumberRef = useRef(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [status, setStatus] = useState<FoilGlintCalibrationStatus>("idle");
  const [activeLighting, setActiveLighting] =
    useState<FoilGlintKey | null>(null);
  const [activeCameraExposure, setActiveCameraExposure] = useState<
    number | null
  >(null);
  const [runningFinish, setRunningFinish] =
    useState<FoilGlintCalibrationFinish | null>(null);
  const [isStopRequested, setIsStopRequested] = useState(false);
  const isStopRequestedRef = useRef(false);

  useEffect(
    () => () => {
      isStopRequestedRef.current = true;
    },
    [],
  );

  const cameraTrack = stream?.getVideoTracks()[0] ?? null;
  const exposureRange = useMemo(
    () => (cameraTrack ? trackImageControlRange(cameraTrack, "exposure") : null),
    [cameraTrack],
  );

  const detectionCameraExposureFor = useCallback(
    (settings: FoilGlintDetectionSettings | null): number | null => {
      if (scanCameraExposure === null) return null;
      return exposureRange
        ? clampToCameraRange(
            foilGlintDetectionCameraExposure(settings, scanCameraExposure),
            exposureRange,
          )
        : scanCameraExposure;
    },
    [exposureRange, scanCameraExposure],
  );

  const cameraExposures = useMemo(() => {
    if (!exposureRange) {
      return scanCameraExposure === null ? [] : [scanCameraExposure];
    }
    const exposures = [
      detectionCameraExposureFor(detectionSettings),
      detectionCameraExposureFor(null),
      ...FOIL_GLINT_CALIBRATION_CAMERA_EXPOSURES.map((exposure) =>
        clampToCameraRange(exposure, exposureRange),
      ),
    ].filter((exposure) => exposure !== null);
    return [...new Set(exposures)].sort((lower, higher) => lower - higher);
  }, [
    detectionCameraExposureFor,
    detectionSettings,
    exposureRange,
    scanCameraExposure,
  ]);

  const chosenCameraExposures = useMemo(() => {
    const sharedCameraExposures = foilGlintSharedCameraExposures(samples).filter(
      (exposure) => cameraExposures.includes(exposure),
    );
    const preselected =
      sharedCameraExposures.length > 0 ? sharedCameraExposures : cameraExposures;
    return cameraExposures.filter((exposure) =>
      (pickedCameraExposures ?? preselected).includes(exposure),
    );
  }, [cameraExposures, pickedCameraExposures, samples]);

  const measureCard = useCallback(
    async (
      isFoil: boolean,
      measuredCameraExposures: number[],
    ): Promise<FoilGlintCalibrationStatus> => {
      const canvas = canvasRef.current;
      if (!canvas || canvas.width === 0) return "cameraFailed";
      const cardNumber = ++lastCardNumberRef.current;
      setCardNumberBeingMeasured(cardNumber);
      setStatus("measuring");
      let failedStatus: FoilGlintCalibrationStatus = "ledFailed";
      try {
        const measurement = await sorter.runWhileLinkIsReserved(() =>
          measureFoilGlintCard({
            sorter,
            canvas,
            drawCurrentFrame,
            ledBrightness,
            cameraExposures: measuredCameraExposures,
            scanCameraExposure,
            applyCameraExposure:
              cameraTrack && exposureRange
                ? async (cameraExposure) => {
                    failedStatus = "cameraFailed";
                    await applyTrackImageControl(
                      cameraTrack,
                      "exposure",
                      cameraExposure,
                    );
                    failedStatus = "ledFailed";
                  }
                : null,
            waitMs: delay,
            onCameraExposureChange: setActiveCameraExposure,
            onLightingChange: setActiveLighting,
          }),
        );
        if (!measurement) {
          setSkippedCount((count) => count + 1);
          return "measured";
        }
        failedStatus = "saveFailed";
        await saveCard({
          cardNumber,
          isFoil,
          thumbnailUrl: encodeImageAsJpeg(
            measurement.cardImage,
            FOIL_GLINT_CALIBRATION_THUMBNAIL_WIDTH,
            FOIL_GLINT_CALIBRATION_THUMBNAIL_QUALITY,
          ),
          profilesByCameraExposure: measurement.profilesByCameraExposure,
        });
        return "measured";
      } catch (error) {
        lastCardNumberRef.current--;
        console.error(
          `[foil-glint] calibration measurement failed (${failedStatus})`,
          error,
        );
        return failedStatus;
      } finally {
        setActiveLighting(null);
        setActiveCameraExposure(null);
      }
    },
    [
      canvasRef,
      cameraTrack,
      drawCurrentFrame,
      exposureRange,
      ledBrightness,
      saveCard,
      scanCameraExposure,
      sorter,
    ],
  );

  const runStack = useCallback(
    async (finish: FoilGlintCalibrationFinish) => {
      isStopRequestedRef.current = false;
      setIsStopRequested(false);
      setRunningFinish(finish);
      lastCardNumberRef.current = cards.reduce(
        (highest, card) => Math.max(highest, card.cardNumber),
        lastCardNumberRef.current,
      );
      let restoreStrip = async () => {};
      try {
        const ledStatesBefore = await sorter.runWhileLinkIsReserved(() =>
          sorter.readLedStates(),
        );
        restoreStrip = () =>
          sorter.runWhileLinkIsReserved(async () => {
            for (const update of ledUpdatesToRestore(ledStatesBefore)) {
              await sorter.sendLedUpdate(update);
            }
          });
        setStatus(
          await runFoilGlintStack({
            feedFirstCard: () => {
              setStatus("feedingNextCard");
              return sorter.feedFirstCard();
            },
            measureCard: () =>
              measureCard(finish === "foil", chosenCameraExposures),
            dropCardAndFeedNext: () => {
              setStatus("feedingNextCard");
              return sorter.dropCardAndFeedNext();
            },
            isStopRequested: () => isStopRequestedRef.current,
          }),
        );
      } catch {
        setStatus("ledFailed");
      } finally {
        await restoreStrip().catch(() => null);
        if (cameraTrack && exposureRange && scanCameraExposure !== null) {
          await applyTrackImageControl(
            cameraTrack,
            "exposure",
            scanCameraExposure,
          ).catch(() => null);
        }
        setRunningFinish(null);
      }
    },
    [
      cameraTrack,
      cards,
      chosenCameraExposures,
      exposureRange,
      measureCard,
      scanCameraExposure,
      sorter,
    ],
  );

  const requestStop = useCallback(() => {
    isStopRequestedRef.current = true;
    setIsStopRequested(true);
  }, []);

  const startOver = () =>
    keptCards.deleteAllCards(undefined, {
      onSuccess: () => {
        lastCardNumberRef.current = 0;
        setSkippedCount(0);
        setPickedCameraExposures(null);
        setStatus("idle");
      },
    });

  const counts = useMemo<FoilGlintCalibrationCounts>(
    () => ({
      foil: samples.filter((sample) => sample.isFoil).length,
      nonFoil: samples.filter((sample) => !sample.isFoil).length,
      skipped: skippedCount,
    }),
    [samples, skippedCount],
  );

  return {
    sorter,
    isCameraExposureLocked: scanCameraExposure !== null,
    cards,
    isCardsLoaded: keptCards.isLoaded,
    isCardsLoadFailed: keptCards.isLoadFailed,
    reloadCards: keptCards.reload,
    isDeletingCards: keptCards.isDeleting,
    setCardRemoved: keptCards.setCardRemoved,
    samples,
    counts,
    status,
    activeLighting,
    activeCameraExposure,
    cardNumberBeingMeasured,
    cameraExposures,
    chosenCameraExposures,
    setChosenCameraExposures: setPickedCameraExposures,
    detectionCameraExposureFor,
    runningFinish,
    isStopRequested,
    runStack,
    requestStop,
    startOver,
  };
}
