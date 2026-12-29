import { useDevice } from "@/features/calibration/api/use-device";
import { useFoilLightingCalibrationCards } from "@/features/calibration/api/use-foil-lighting-calibration-cards";
import { useFoilLightingSorter } from "@/features/calibration/api/use-foil-lighting-sorter";
import { measureFoilLightingCard } from "@/features/calibration/lib/foil-lighting-calibration";
import { runFoilLightingStack } from "@/features/calibration/lib/foil-lighting-stack";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import {
  applyTrackImageControl,
  clampToCameraRange,
  trackImageControlRange,
} from "@/features/scanner/lib/camera-image-controls";
import { encodeImageAsJpeg } from "@/features/scanner/lib/encode-image-data";
import {
  FOIL_LIGHTING_CALIBRATION_THUMBNAIL_QUALITY,
  FOIL_LIGHTING_CALIBRATION_THUMBNAIL_WIDTH,
} from "@/lib/constants/calibration";
import { delay } from "@/lib/delay";
import type {
  FoilColorShiftMapPreviewData,
  FoilLightingCalibrationCounts,
  FoilLightingCalibrationFinish,
  FoilLightingCalibrationStatus,
  MeasureFoilLightingCardInput,
  RunFoilCalibrationCardsInput,
} from "@/lib/interfaces/calibration";
import {
  FOIL_FINISH_REGIONS_BY_GAME_KEY,
  FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
  FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY,
  FOIL_LIGHTING_AVERAGED_FRAMES_PER_LED,
  FOIL_LIGHTING_CALIBRATION_CAMERA_EXPOSURES,
  FOIL_LIGHTING_SINGLE_LED_KEYS,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  comparableFoilLightingSamples,
  foilColorShiftMapImage,
  foilColorShiftOf,
  foilLightingDetectionCameraExposure,
  foilLightingSharedCameraExposures,
  isMeasuredWithFramesPerLed,
  ledUpdatesToRestore,
  narrowedFoilLightingCameraExposures,
  readFoilFinishRegions,
  type FoilLightingDetectionSettings,
  type FoilLightingKey,
  type FoilLightingOptimizeOptions,
} from "@magic-vault/shared";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";

export function useFoilLightingCalibration(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  drawCurrentFrame: () => void,
  detectionSettings: FoilLightingDetectionSettings | null,
  gameKey: string | null,
) {
  const sorter = useFoilLightingSorter();
  const device = useDevice();
  const isColorShiftMapEnabled = useFeatureFlag("foilColorShiftMap");
  const areReadingChecksEnabled = useFeatureFlag("foilReadingChecks");
  const framesPerLed = areReadingChecksEnabled
    ? FOIL_LIGHTING_AVERAGED_FRAMES_PER_LED
    : 1;
  const ledBrightness = device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS;
  const { stream, imageControlValues, imageControlRanges } = useCameraContext();
  const scanCameraExposure = imageControlValues.exposure;
  const keptCards = useFoilLightingCalibrationCards(gameKey);
  const { cards: sorterCards, saveCard } = keptCards;
  const [includesReusedCards, setIncludesReusedCards] = useState(true);
  const ownCards = useMemo(
    () => sorterCards.filter((card) => (card.gameKey ?? null) === gameKey),
    [gameKey, sorterCards],
  );
  const cards = useMemo(
    () =>
      gameKey === null && includesReusedCards ? sorterCards : ownCards,
    [gameKey, includesReusedCards, ownCards, sorterCards],
  );
  const hasReusableCards =
    gameKey === null && sorterCards.length > ownCards.length;
  const { samples, reusedCards, outdatedCardCount } = useMemo(() => {
    const keptCardsInView = cards.filter((card) => !card.isRemoved);
    const comparableKeptCards = keptCardsInView.filter((card) =>
      isMeasuredWithFramesPerLed(card, framesPerLed),
    );
    const keptOwnCards = comparableKeptCards.filter(
      (card) => (card.gameKey ?? null) === gameKey,
    );
    const reusableCards = comparableKeptCards.filter(
      (card) => (card.gameKey ?? null) !== gameKey,
    );
    const comparableCards = comparableFoilLightingSamples(
      keptOwnCards,
      reusableCards,
    );
    return {
      samples: [...keptOwnCards, ...comparableCards],
      reusedCards: {
        usedCount: comparableCards.length,
        leftOutCount: reusableCards.length - comparableCards.length,
      },
      outdatedCardCount: keptCardsInView.length - comparableKeptCards.length,
    };
  }, [cards, framesPerLed, gameKey]);
  const [wantsQuickMeasuring, setWantsQuickMeasuring] = useState(false);
  const [isCheckingRepeats, setIsCheckingRepeats] = useState(false);
  const [repeatReadingsByCard, setRepeatReadingsByCard] = useState<number[][]>(
    [],
  );
  const [pickedCameraExposures, setPickedCameraExposures] = useState<
    number[] | null
  >(null);
  const [cardNumberBeingMeasured, setCardNumberBeingMeasured] = useState(1);
  const lastCardNumberRef = useRef(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [status, setStatus] = useState<FoilLightingCalibrationStatus>("idle");
  const [activeLighting, setActiveLighting] =
    useState<FoilLightingKey | null>(null);
  const [activeCameraExposure, setActiveCameraExposure] = useState<
    number | null
  >(null);
  const [colorShiftMapPreview, setColorShiftMapPreview] =
    useState<FoilColorShiftMapPreviewData | null>(null);
  const [runningFinish, setRunningFinish] =
    useState<FoilLightingCalibrationFinish | null>(null);
  const [isStopRequested, setIsStopRequested] = useState(false);
  const isStopRequestedRef = useRef(false);
  const cardSaveRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const saveUnsavedCardRef = useRef<(() => Promise<void>) | null>(null);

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
    (settings: FoilLightingDetectionSettings | null): number | null => {
      if (scanCameraExposure === null) return null;
      return exposureRange
        ? clampToCameraRange(
            foilLightingDetectionCameraExposure(settings, scanCameraExposure),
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
      ...FOIL_LIGHTING_CALIBRATION_CAMERA_EXPOSURES.map((exposure) =>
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

  const readingSpread = detectionSettings?.readingSpread;
  const optimizeOptions = useMemo<FoilLightingOptimizeOptions>(
    () => ({ readingSpread, scanCameraExposure }),
    [readingSpread, scanCameraExposure],
  );
  const savedCameraExposure =
    detectionSettings?.cameraExposure === undefined
      ? null
      : detectionCameraExposureFor(detectionSettings);
  const canMeasureQuickly =
    areReadingChecksEnabled &&
    savedCameraExposure !== null &&
    (detectionSettings?.framesPerLed ?? 1) === framesPerLed &&
    foilLightingSharedCameraExposures(samples).includes(savedCameraExposure);
  const isQuickMeasuring = canMeasureQuickly && wantsQuickMeasuring;

  const narrowedCameraExposures = useMemo(
    () =>
      pickedCameraExposures === null
        ? (narrowedFoilLightingCameraExposures(
            samples,
            optimizeOptions,
          )?.filter((exposure) =>
            cameraExposures.includes(exposure),
          ) ?? [])
        : [],
    [cameraExposures, optimizeOptions, pickedCameraExposures, samples],
  );

  const chosenCameraExposures = useMemo(() => {
    if (narrowedCameraExposures.length > 0) return narrowedCameraExposures;
    const sharedCameraExposures = foilLightingSharedCameraExposures(samples).filter(
      (exposure) => cameraExposures.includes(exposure),
    );
    const preselected =
      sharedCameraExposures.length > 0 ? sharedCameraExposures : cameraExposures;
    return cameraExposures.filter((exposure) =>
      (pickedCameraExposures ?? preselected).includes(exposure),
    );
  }, [cameraExposures, narrowedCameraExposures, pickedCameraExposures, samples]);
  const chosenCameraExposuresRef = useRef(chosenCameraExposures);
  chosenCameraExposuresRef.current = chosenCameraExposures;

  const startSavingUnsavedCard = useCallback(() => {
    const saveUnsavedCard = saveUnsavedCardRef.current;
    if (!saveUnsavedCard) return;
    cardSaveRef.current = saveUnsavedCard().then(
      () => {
        saveUnsavedCardRef.current = null;
        return true;
      },
      (error: unknown) => {
        console.error("[foil-lighting] saving a calibration card failed", error);
        return false;
      },
    );
  }, []);

  const measureLoadedCard = useCallback(
    (
      target: Pick<
        MeasureFoilLightingCardInput,
        "cameraExposures" | "litLedKeys" | "framesPerLed" | "comparesMethods"
      >,
      canvas: HTMLCanvasElement,
      onFailingPartChange: (status: FoilLightingCalibrationStatus) => void,
    ) =>
      sorter.runWhileLinkIsReserved(() =>
        measureFoilLightingCard({
          ...target,
          sorter,
          canvas,
          drawCurrentFrame,
          ledBrightness,
          mapCameraExposure: detectionCameraExposureFor(detectionSettings),
          scanCameraExposure,
          applyCameraExposure:
            cameraTrack && exposureRange
              ? async (cameraExposure) => {
                  onFailingPartChange("cameraFailed");
                  await applyTrackImageControl(
                    cameraTrack,
                    "exposure",
                    cameraExposure,
                  );
                  onFailingPartChange("ledFailed");
                }
              : null,
          waitMs: delay,
          onCameraExposureChange: setActiveCameraExposure,
          onLightingChange: setActiveLighting,
        }),
      ),
    [
      cameraTrack,
      detectionCameraExposureFor,
      detectionSettings,
      drawCurrentFrame,
      exposureRange,
      ledBrightness,
      scanCameraExposure,
      sorter,
    ],
  );

  const measureCard = useCallback(
    async (
      isFoil: boolean,
      measuredCameraExposures: number[],
    ): Promise<FoilLightingCalibrationStatus> => {
      const canvas = canvasRef.current;
      if (!canvas || canvas.width === 0) return "cameraFailed";
      const cardNumber = ++lastCardNumberRef.current;
      setCardNumberBeingMeasured(cardNumber);
      setStatus("measuring");
      let failedStatus: FoilLightingCalibrationStatus = "ledFailed";
      try {
        const measurement = await measureLoadedCard(
          {
            cameraExposures:
              isQuickMeasuring && savedCameraExposure !== null
                ? [savedCameraExposure]
                : measuredCameraExposures,
            litLedKeys:
              isQuickMeasuring && detectionSettings
                ? detectionSettings.litLedKeys
                : FOIL_LIGHTING_SINGLE_LED_KEYS,
            framesPerLed,
            comparesMethods: areReadingChecksEnabled,
          },
          canvas,
          (status) => {
            failedStatus = status;
          },
        );
        if (!measurement) {
          setSkippedCount((count) => count + 1);
          return "measured";
        }
        const thumbnailUrl = encodeImageAsJpeg(
          measurement.cardImage,
          FOIL_LIGHTING_CALIBRATION_THUMBNAIL_WIDTH,
          FOIL_LIGHTING_CALIBRATION_THUMBNAIL_QUALITY,
        );
        const mapImage = foilColorShiftMapImage(
          measurement.colorShiftMap,
          detectionSettings?.colorShiftThreshold,
        );
        const { artColorShift, outsideArtColorShift } = readFoilFinishRegions(
          measurement.colorShiftMap,
          FOIL_FINISH_REGIONS_BY_GAME_KEY.pokemon,
          "upright",
          detectionSettings?.colorShiftThreshold ??
            FOIL_COLOR_SHIFT_CALIBRATION_MIN_THRESHOLD,
        );
        setColorShiftMapPreview({
          cardNumber,
          photoUrl: thumbnailUrl,
          mapUrl: encodeImageAsJpeg(
            mapImage,
            mapImage.width,
            FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY,
          ),
          artColorShift,
          outsideArtColorShift,
        });
        const measuredCard = {
          cardNumber,
          isFoil,
          thumbnailUrl,
          ...(isColorShiftMapEnabled && {
            colorShiftMapUrl: encodeImageAsJpeg(
              mapImage,
              FOIL_LIGHTING_CALIBRATION_THUMBNAIL_WIDTH,
              FOIL_COLOR_SHIFT_MAP_JPEG_QUALITY,
            ),
          }),
          profilesByCameraExposure: measurement.profilesByCameraExposure,
        };
        saveUnsavedCardRef.current = () => saveCard(measuredCard);
        startSavingUnsavedCard();
        return "measured";
      } catch (error) {
        lastCardNumberRef.current--;
        console.error(
          `[foil-lighting] calibration measurement failed (${failedStatus})`,
          error,
        );
        return failedStatus;
      } finally {
        setActiveLighting(null);
        setActiveCameraExposure(null);
      }
    },
    [
      areReadingChecksEnabled,
      canvasRef,
      detectionSettings,
      framesPerLed,
      isColorShiftMapEnabled,
      isQuickMeasuring,
      measureLoadedCard,
      saveCard,
      savedCameraExposure,
      startSavingUnsavedCard,
    ],
  );

  const runCards = useCallback(
    async ({
      measure,
      finishSavingCard,
      isStopRequested: isStopRequestedNow,
    }: RunFoilCalibrationCardsInput) => {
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
          await runFoilLightingStack({
            feedFirstCard: () => {
              setStatus("feedingNextCard");
              return sorter.feedFirstCard();
            },
            measureCard: measure,
            dropCardAndFeedNext: () => {
              setStatus("feedingNextCard");
              return sorter.dropCardAndFeedNext();
            },
            finishSavingCard,
            isStopRequested: isStopRequestedNow,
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
      }
    },
    [cameraTrack, exposureRange, scanCameraExposure, sorter],
  );

  const runStack = useCallback(
    async (finish: FoilLightingCalibrationFinish) => {
      isStopRequestedRef.current = false;
      setIsStopRequested(false);
      setRunningFinish(finish);
      lastCardNumberRef.current = ownCards.reduce(
        (highest, card) => Math.max(highest, card.cardNumber),
        lastCardNumberRef.current,
      );
      try {
        startSavingUnsavedCard();
        if (!(await cardSaveRef.current)) {
          setStatus("saveFailed");
          return;
        }
        await runCards({
          measure: () =>
            measureCard(finish === "foil", chosenCameraExposuresRef.current),
          finishSavingCard: () => cardSaveRef.current,
          isStopRequested: () => isStopRequestedRef.current,
        });
      } finally {
        setRunningFinish(null);
      }
    },
    [measureCard, ownCards, runCards, startSavingUnsavedCard],
  );

  const measureRepeatedCard = useCallback(async (): Promise<FoilLightingCalibrationStatus> => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0) return "cameraFailed";
    if (!detectionSettings || savedCameraExposure === null) return "ledFailed";
    let failedStatus: FoilLightingCalibrationStatus = "ledFailed";
    try {
      const measurement = await measureLoadedCard(
        {
          cameraExposures: [savedCameraExposure],
          litLedKeys: detectionSettings.litLedKeys,
          framesPerLed: detectionSettings.framesPerLed ?? 1,
          comparesMethods: areReadingChecksEnabled,
        },
        canvas,
        (status) => {
          failedStatus = status;
        },
      );
      const reading =
        measurement &&
        foilColorShiftOf(
          measurement.profilesByCameraExposure[0].profile,
          detectionSettings.litLedKeys,
          detectionSettings.colorShiftMethod,
        );
      if (reading === null) {
        setSkippedCount((count) => count + 1);
        return "measured";
      }
      setRepeatReadingsByCard((byCard) => [
        ...byCard.slice(0, -1),
        [...(byCard.at(-1) ?? []), reading],
      ]);
      return "measured";
    } catch (error) {
      console.error("[foil-lighting] repeat measurement failed", error);
      return failedStatus;
    } finally {
      setActiveLighting(null);
      setActiveCameraExposure(null);
    }
  }, [
    areReadingChecksEnabled,
    canvasRef,
    detectionSettings,
    measureLoadedCard,
    savedCameraExposure,
  ]);

  const runRepeatCheck = useCallback(async () => {
    setIsCheckingRepeats(true);
    try {
      await runCards({
        measure: measureRepeatedCard,
        finishSavingCard: async () => true,
        isStopRequested: () => true,
      });
    } finally {
      setIsCheckingRepeats(false);
    }
  }, [measureRepeatedCard, runCards]);

  const requestStop = useCallback(() => {
    isStopRequestedRef.current = true;
    setIsStopRequested(true);
  }, []);

  const forgetRun = () => {
    lastCardNumberRef.current = 0;
    setSkippedCount(0);
    setColorShiftMapPreview(null);
    setPickedCameraExposures(null);
    setRepeatReadingsByCard([]);
    setStatus("idle");
  };

  const startOver = () =>
    keptCards.deleteAllCards(undefined, {
      onSuccess: () => {
        saveUnsavedCardRef.current = null;
        cardSaveRef.current = Promise.resolve(true);
        forgetRun();
      },
    });

  const counts = useMemo<FoilLightingCalibrationCounts>(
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
    isWhiteBalanceSteady:
      !imageControlRanges.whiteBalance || imageControlValues.whiteBalance !== null,
    optimizeOptions,
    canMeasureQuickly,
    isQuickMeasuring,
    setIsQuickMeasuring: setWantsQuickMeasuring,
    canCheckRepeats: areReadingChecksEnabled && savedCameraExposure !== null,
    isCheckingRepeats,
    repeatReadingsByCard,
    runRepeatCheck,
    startNextRepeatCard: () =>
      setRepeatReadingsByCard((byCard) => [...byCard, []]),
    clearRepeatReadings: () => setRepeatReadingsByCard([]),
    cards,
    hasOwnCards: ownCards.length > 0,
    hasReusableCards,
    includesReusedCards,
    setIncludesReusedCards,
    reusedCards,
    outdatedCardCount,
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
    colorShiftMapPreview,
    cameraExposures,
    chosenCameraExposures,
    isChoosingCameraExposures: pickedCameraExposures === null,
    narrowedCameraExposures,
    setChosenCameraExposures: setPickedCameraExposures,
    detectionCameraExposureFor,
    runningFinish,
    isStopRequested,
    runStack,
    requestStop,
    forgetRun,
    startOver,
  };
}
