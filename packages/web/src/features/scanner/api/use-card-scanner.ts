import { createBrowserScanTiming, scanTimingSettingsOptions } from "./scan-timings";
import type { BrowserScanTimingCapture } from "@/lib/interfaces/scanner";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { useDevice } from "@/features/calibration/api/use-device";
import { useCollections } from "@/features/collections/api/use-collections";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useStation } from "@/features/scanner/api/use-stations";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { drawDetectionOverlay } from "@/features/scanner/lib/card-detection";
import { scanLog } from "@/lib/scan-log";
import {
  captureCardImageAtContour,
  captureDewarpedCardImage,
  captureDewarpedCardImageAt,
  searchCardImageWithConsensus,
} from "@/features/scanner/lib/card-image-search";
import { copyFrameInto } from "@/features/scanner/lib/client-vectorize";
import { detectCardCorners } from "@/features/scanner/lib/cornelius";
import { getOnnxRuntimeFailure } from "@/features/scanner/lib/onnx-runtime";
import { createOutlineAnimator } from "@/features/scanner/lib/outline-animator";
import { startVideoPreviewLoop } from "@/features/scanner/lib/video-preview-loop";
import {
  contourFingerprint,
  fingerprintDistance,
  handScanTrackingPixels,
} from "@/features/scanner/lib/hand-scan";
import { readScannerControlCode } from "@/features/scanner/lib/scanner-control-code";
import { releaseCanvases } from "@/features/scanner/lib/scan-canvas";
import { drawScanPageCardRegion } from "@/features/scanner/lib/scan-image-file";
import { releaseDocumentScannerPages } from "@/features/scanner/lib/scan-page-source";
import {
  orientDocumentScanImages,
  scanPageCardCropDataUrl,
  scanPageCardImageDataUrl,
  scanPageImageDataUrl,
} from "@/features/scanner/lib/scan-page-card-image";
import {
  HAND_SCAN_CARD_TRACKING_STATUSES,
  HAND_SCAN_REARM_FINGERPRINT_DIFF,
  HAND_SCAN_TRACKING_STATUSES,
  SCANNABLE_STATUSES,
  SCANNER_HELPER_DPI,
  SCANNER_LIVE_DETECTION_INTERVAL_MS,
  LIVE_DETECTION_STATUSES,
} from "@/lib/constants/scanner";
import {
  drawFullResolutionVideoFrame,
  drawVideoFrame,
  fitCanvasesToContainer,
  liveScanFrameSize,
  observeContainerResize,
} from "@/features/scanner/lib/canvas-fit";
import type {
  BrowserScanOutcome,
  RunningFoilGlintCheck,
  CardScannerOptions,
  DocumentScannerFeedTiming,
  DocumentScanSavedImages,
  EarlyRoutedScan,
  QueuedHandScanCard,
  ScanSecondAttemptHoldView,
  SettledCardCapture,
  VideoPreviewLoop,
} from "@/lib/interfaces/scanner";
import {
  CARD_SEARCH_ALL_LANGUAGES,
  DEFAULT_CAPTURE_SETTLE_DELAY_MS,
  DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  DEFAULT_SCAN_REGION,
  getDefaultCardContour,
  OCR_REGIONS_BY_GAME_KEY,
  type CardContour,
  type CornerDetection,
  type ScanTiming,
  cardFingerprint,
  createHandScanCardTracker,
  HAND_SCAN_MAX_QUEUED_CARDS,
  HAND_SCAN_OBSERVATION_INTERVAL_MS,
  HAND_SCAN_MAX_CORNER_SHIFT_RATIO,
  HAND_SCAN_REARM_SHIFT_RATIO,
  HAND_SCAN_REMOVAL_TICKS,
  HAND_SCAN_STABLE_TICKS,
  maxCornerShift,
  comesInFoilAndPlain,
  runScanWorkflow,
  scanSecondAttemptSettings,
  type ScanSecondAttemptChoice,
  CARD_SETTLE_MAX_CORNER_SHIFT_RATIO,
  CARD_SETTLE_POLL_INTERVAL_MS,
  FOIL_GLINT_CARD_HEIGHT,
  FOIL_GLINT_CARD_WIDTH,
  CARD_SETTLE_STABLE_TICKS,
  createCardSettleTracker,
  createSharpnessBaseline,
  type ScanOrientation,
  type PlayingCardWithDistance,
  type ScannerStatus,
  type ScanVectorizeSource,
  presetMatchGameKeys,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
  type ScanOcrMode,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

let sharedAudioCtx: AudioContext | null = null;
function getAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioContext();
  }
  return sharedAudioCtx;
}

function playDingSound() {
  const ctx = getAudioContext();
  if (ctx.state === "suspended") ctx.resume();

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, ctx.currentTime);
  oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.1);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.3);
}

function playScanDoneDingSound() {
  const ctx = getAudioContext();
  if (ctx.state === "suspended") ctx.resume();

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(1320, ctx.currentTime);

  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + 0.25);
}

export function useCardScanner({
  onSearchResults,
  onNoMatch,
  onControlCode,
  isRemoval,
  onRemoval,
  onRouteEarly,
  checkFoilByNudge,
  checkFoilByLighting,
  foilGlintCheck,
  onError,
  rotated = true,
  scanRegion: scanRegionProp,
  autoCapture = false,
  skipDuplicateCheck = false,
  holdsHandScanRepeats = false,
  tracksHandScannedCards = false,
  dingsAfterEveryScan = false,
  pileScope = null,
  pausesForSecondAttempt = false,
}: CardScannerOptions = {}) {
  const { t } = useTranslation("scanner");
  const {
    stream,
    status: cameraStatus,
    errorMessage: cameraError,
    cameras,
    selectedCameraId,
    selectCamera,
    retryCamera,
    stopCamera,
    cameraSource,
    phonePairingStatus,
    phonePairingUrl,
    startPhonePairing,
    stopPhonePairing,
    phoneCapturesWhenCardSettles,
    requestPhoneCapture,
    takeDocumentScannerPages,
  } = useCameraContext();
  const phoneCapturesWhenCardSettlesRef = useRef(phoneCapturesWhenCardSettles);
  phoneCapturesWhenCardSettlesRef.current = phoneCapturesWhenCardSettles;
  const { activeCollection } = useCollections();
  const {
    forceSetCodes: preferredSetCodes,
    forceFoilType: preferredFoilType,
    playLedRuleEvent,
  } = useScannedCards();
  const { selectedSet: activePreset } = useBinConfigs();
  const matchGameKeysRef = useRef<string[]>([]);
  matchGameKeysRef.current = presetMatchGameKeys(activePreset);
  const { activeOrg } = useOrg();
  const { data: timingSettings } = useQuery(scanTimingSettingsOptions(activeOrg?.id));
  const timingConfigurationRef = useRef({ orgId: activeOrg?.id, enabled: timingSettings?.enabled ?? false });
  timingConfigurationRef.current = { orgId: activeOrg?.id, enabled: timingSettings?.enabled ?? false };
  const timingSessionRef = useRef(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
  const pendingTimingCaptureRef = useRef<BrowserScanTimingCapture | null>(null);
  const pendingFeedTimingRef = useRef<ScanTiming | null>(null);
  const beginDocumentScannerFeedTiming = useCallback((): DocumentScannerFeedTiming | null => {
    const configuration = timingConfigurationRef.current;
    if (!configuration.enabled || !configuration.orgId) return null;
    const timing = createBrowserScanTiming(configuration.orgId, timingSessionRef.current);
    const finishFeed = timing.start("feed");
    return {
      finish: (result) => {
        finishFeed(result.type === "page" ? "ok" : "failed");
        if (result.type !== "page") return;
        const scannerTimings = result.scannerTimings;
        if (scannerTimings) {
          timing.recordSpanEndingNow(
            "documentScanner",
            scannerTimings.waitedForPageMs + scannerTimings.savedPageMs,
          );
        }
        pendingFeedTimingRef.current = timing;
      },
    };
  }, []);
  const measureDocumentScannerCardLanding = useCallback((landing: Promise<boolean>) => {
    const timing = pendingFeedTimingRef.current;
    if (!timing) return;
    const finishLanding = timing.start("cardLanding");
    landing.then(
      (arrived) => finishLanding(arrived ? "ok" : "failed"),
      () => finishLanding("failed"),
    );
  }, []);

  const device = useDevice();
  const { isActive: isActiveStation } = useStation();
  const isActiveStationRef = useRef(isActiveStation);
  isActiveStationRef.current = isActiveStation;
  const { data: billingData } = useQuery(billingQueryOptions(activeOrg?.id));

  const isAtScanLimit =
    billingData?.dailyLimit != null &&
    billingData.cardsScannedToday >= billingData.dailyLimit;
  const isAtScanLimitRef = useRef(isAtScanLimit);
  isAtScanLimitRef.current = isAtScanLimit;

  const rotatedRef = useRef(rotated);
  rotatedRef.current = rotated;

  const autoCaptureRef = useRef(autoCapture);
  autoCaptureRef.current = autoCapture;
  const skipDuplicateCheckRef = useRef(skipDuplicateCheck);
  skipDuplicateCheckRef.current = skipDuplicateCheck;
  const holdsHandScanRepeatsRef = useRef(holdsHandScanRepeats);
  holdsHandScanRepeatsRef.current = holdsHandScanRepeats;
  const tracksHandScannedCardsRef = useRef(tracksHandScannedCards);
  tracksHandScannedCardsRef.current = tracksHandScannedCards;
  const dingsAfterEveryScanRef = useRef(dingsAfterEveryScan);
  dingsAfterEveryScanRef.current = dingsAfterEveryScan;
  const holdsRepeatCards = () => 
    autoCaptureRef.current &&
    holdsHandScanRepeatsRef.current &&
    !tracksHandScannedCardsRef.current;
  const handScanArmedRef = useRef(true);
  const handScanStableTicksRef = useRef(0);
  const handScanAbsentTicksRef = useRef(0);
  const handScanLastContourRef = useRef<CardContour | null>(null);
  const handScanCapturedContourRef = useRef<CardContour | null>(null);
  const handScanCapturedFingerprintRef = useRef<Float32Array | null>(null);
  const captureCardRef = useRef<() => void>(() => {});
  const isTrackingHandScannedCards = tracksHandScannedCards && autoCapture;
  const [handScanSharpnessBaseline] = useState(() => createSharpnessBaseline());
  const [handScanCardTracker] = useState(() =>
    createHandScanCardTracker({ sharpnessBaseline: handScanSharpnessBaseline }),
  );
  const queuedHandScanCardsRef = useRef<QueuedHandScanCard[]>([]);
  const handScanFrameRef = useRef<HTMLCanvasElement | null>(null);
  const handScanFullResolutionFrameRef = useRef<HTMLCanvasElement | null>(null);
  const lastHandScanCardIdRef = useRef<string | null>(null);
  const captureQueuedHandScanCardRef = useRef<() => void>(() => {});

  const scanRegion =
    scanRegionProp ?? device?.scanRegion ?? DEFAULT_SCAN_REGION;
  const scanRegionRef = useRef(scanRegion);
  scanRegionRef.current = scanRegion;

  const captureSettleDelayMs =
    device?.captureSettleDelayMs ?? DEFAULT_CAPTURE_SETTLE_DELAY_MS;
  const captureSettleDelayMsRef = useRef(captureSettleDelayMs);
  captureSettleDelayMsRef.current = captureSettleDelayMs;
  const captureStillCardTimeoutMsRef = useRef(DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS);
  captureStillCardTimeoutMsRef.current =
    device?.captureStillCardTimeoutMs ?? DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS;

  const matchesNeeded = device?.matchesNeeded ?? DEFAULT_MATCHES_NEEDED;
  const matchesNeededRef = useRef(matchesNeeded);
  matchesNeededRef.current = matchesNeeded;

  const checkBothOrientations =
    device?.checkBothOrientations ?? DEFAULT_CHECK_BOTH_ORIENTATIONS;
  const checkBothOrientationsRef = useRef(checkBothOrientations);
  checkBothOrientationsRef.current = checkBothOrientations;

  const flipCameraRef = useRef(device?.flipCamera ?? false);
  flipCameraRef.current = device?.flipCamera ?? false;

  const activeCollectionGuidRef = useRef(activeCollection?.guid);
  activeCollectionGuidRef.current = activeCollection?.guid;
  const preferredSetCodesRef = useRef(preferredSetCodes);
  preferredSetCodesRef.current = preferredSetCodes;
  const preferredFoilTypeRef = useRef(preferredFoilType);
  preferredFoilTypeRef.current = preferredFoilType;

  const gameKeyRef = useRef<string | undefined>(undefined);
  gameKeyRef.current = pileScope ? pileScope.gameKey : activeCollection?.game?.key;
  const pileScopeRef = useRef(pileScope);
  pileScopeRef.current = pileScope;

  const videoRef = useRef<HTMLVideoElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [outlineAnimator] = useState(() =>
    createOutlineAnimator(() => overlayCanvasRef.current),
  );
  const previewLoopRef = useRef<VideoPreviewLoop | null>(null);
  const liveOutlineShownRef = useRef(false);

  const statusRef = useRef<ScannerStatus>("initializing");
  const cameraGenerationRef = useRef(0);
  const lastScannedCardIdRef = useRef<string | null>(null);
  const isCapturingRef = useRef(false);
  const settleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleWatchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const settleWatchRunRef = useRef(0);
  const [sharpnessBaseline] = useState(() => createSharpnessBaseline());
  const [settleTracker] = useState(() =>
    createCardSettleTracker(
      CARD_SETTLE_STABLE_TICKS,
      CARD_SETTLE_MAX_CORNER_SHIFT_RATIO,
      sharpnessBaseline,
    ),
  );
  const settleFrameRef = useRef<HTMLCanvasElement | null>(null);
  const sharpestSettleFrameRef = useRef<HTMLCanvasElement | null>(null);
  const sharpestSettledCaptureRef = useRef<SettledCardCapture | null>(null);
  const settleFullResolutionFrameRef = useRef<HTMLCanvasElement | null>(null);
  const captureFullResolutionFrameRef = useRef<HTMLCanvasElement | null>(null);
  const cardArrivedWhileCapturingRef = useRef(false);
  const preferredOrientationRef = useRef<ScanOrientation | null>(null);
  const preferredDocumentScanOrientationRef = useRef<ScanOrientation | null>(null);
  const onSearchResultsRef = useRef(onSearchResults);
  const onNoMatchRef = useRef(onNoMatch);
  const onControlCodeRef = useRef(onControlCode);
  const isRemovalRef = useRef(isRemoval);
  isRemovalRef.current = isRemoval;
  const onRemovalRef = useRef(onRemoval);
  onRemovalRef.current = onRemoval;
  const onRouteEarlyRef = useRef(onRouteEarly);
  onRouteEarlyRef.current = onRouteEarly;
  const checkFoilByNudgeRef = useRef(checkFoilByNudge);
  checkFoilByNudgeRef.current = checkFoilByNudge;
  const checkFoilByLightingRef = useRef(checkFoilByLighting);
  checkFoilByLightingRef.current = checkFoilByLighting;
  const foilGlintCheckRef = useRef(foilGlintCheck);
  foilGlintCheckRef.current = foilGlintCheck;
  const foilGlintFrameRef = useRef<HTMLCanvasElement | null>(null);
  const handleErrorRef = useRef<(msg: string) => void>(() => {});

  const [status, setStatus] = useState<ScannerStatus>("initializing");
  const [errorMessage, setErrorMessage] = useState("");
  const [duplicateCard, setDuplicateCard] =
    useState<PlayingCardWithDistance | null>(null);
  const [debugImageUrl, setDebugImageUrl] = useState<string | null>(null);
  const capturedImageUrlRef = useRef<string | null>(null);
  const vectorizedOnRef = useRef<ScanVectorizeSource | undefined>(undefined);
  const capturedBackImageUrlRef = useRef<string | undefined>(undefined);
  const [allowDuplicates, setAllowDuplicates] = useState(true);
  const { data: orgSettings } = useQuery(
    orgSettingsQueryOptions(activeOrg?.id),
  );
  const secondAttemptSettingsRef = useRef(scanSecondAttemptSettings(null));
  secondAttemptSettingsRef.current = pausesForSecondAttempt
    ? scanSecondAttemptSettings(orgSettings)
    : null;
  const [secondAttemptHold, setSecondAttemptHold] =
    useState<ScanSecondAttemptHoldView | null>(null);
  const resolveSecondAttemptRef = useRef<
    ((choice: ScanSecondAttemptChoice) => void) | null
  >(null);
  const resolveSecondAttempt = useCallback(
    (choice: ScanSecondAttemptChoice) => {
      const resolve = resolveSecondAttemptRef.current;
      resolveSecondAttemptRef.current = null;
      setSecondAttemptHold(null);
      resolve?.(choice);
    },
    [],
  );
  useEffect(() => {
    if (!pausesForSecondAttempt) resolveSecondAttempt("stopped");
  }, [pausesForSecondAttempt, resolveSecondAttempt]);
  useEffect(
    () => () => resolveSecondAttemptRef.current?.("stopped"),
    [],
  );
  const scanGameKey = pileScope ? pileScope.gameKey : activeCollection?.game?.key;
  const ocrSupported =
    (pileScope != null || !activeCollection?.sortsByGame) &&
    (OCR_REGIONS_BY_GAME_KEY[scanGameKey ?? ""]?.length ?? 0) > 0;
  const readsPrintedLanguageEveryScanRef = useRef(false);
  readsPrintedLanguageEveryScanRef.current = readsPrintedLanguageEveryScan(
    pileScope
      ? { matchAllLanguages: pileScope.lang === CARD_SEARCH_ALL_LANGUAGES }
      : activeCollection,
    scanGameKey,
  );
  const ocrModeRef = useRef<ScanOcrMode>("off");
  ocrModeRef.current = scanOcrMode(
    orgSettings,
    ocrSupported,
    readsPrintedLanguageEveryScanRef.current,
  );
  const savesFullResolutionPhotoRef = useRef(false);
  savesFullResolutionPhotoRef.current = orgSettings?.saveFullResolutionScanPhotos === true;
  const [hasStillPhoto, setHasStillPhoto] = useState(false);

  useEffect(() => {
    if (cameraSource === "local") setHasStillPhoto(false);
  }, [cameraSource]);

  const tRef = useRef(t);
  tRef.current = t;

  const updateStatus = useCallback((newStatus: ScannerStatus) => {
    statusRef.current = newStatus;
    setStatus(newStatus);
  }, []);

  const handleError = useCallback(
    (msg: string) => {
      updateStatus("error");
      setErrorMessage(msg);
      onError?.(msg);
    },
    [onError, updateStatus],
  );

  useEffect(() => {
    onSearchResultsRef.current = onSearchResults;
  }, [onSearchResults]);

  useEffect(() => {
    onNoMatchRef.current = onNoMatch;
  }, [onNoMatch]);

  useEffect(() => {
    onControlCodeRef.current = onControlCode;
  }, [onControlCode]);

  useEffect(() => {
    handleErrorRef.current = handleError;
  }, [handleError]);

  useEffect(() => {
    if (cameraSource === "phone") return;
    if (cameraStatus === "requesting") {
      updateStatus("requesting-camera");
    } else if (cameraStatus === "error") {
      updateStatus("error");
      setErrorMessage(cameraError);
    } else if (cameraStatus === "idle") {
      updateStatus("initializing");
    }
  }, [cameraStatus, cameraError, cameraSource, updateStatus]);

  useEffect(() => {
    if (cameraSource !== "phone") return;
    updateStatus(
      phonePairingStatus === "connected" ? "paused" : "initializing",
    );
  }, [cameraSource, phonePairingStatus, updateStatus]);

  useEffect(() => {
    if (cameraSource === "document-scanner" && cameraStatus === "ready") {
      updateStatus("paused");
    }
  }, [cameraSource, cameraStatus, updateStatus]);

  const drawLatestVideoFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = displayCanvasRef.current;
    if (!video || !canvas || video.readyState < video.HAVE_CURRENT_DATA) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (ctx) drawVideoFrame(ctx, video, flipCameraRef.current);
  }, []);

  const captureFullResolutionFrameInto = useCallback(
    (target: RefObject<HTMLCanvasElement | null>) => {
      const video = videoRef.current;
      const canvas = displayCanvasRef.current;
      if (!savesFullResolutionPhotoRef.current || !video || !canvas) return null;
      target.current ??= document.createElement("canvas");
      return drawFullResolutionVideoFrame(target.current, video, canvas, flipCameraRef.current);
    },
    [],
  );

  const performCapture = useCallback(
    async (
      checkDuplicate: boolean,
      contour: CardContour | null | undefined,
      fromLiveVideo: boolean,
      documentScanImages?: DocumentScanSavedImages,
      settledCapture: SettledCardCapture | null = null,
      queuedHandScanCard: QueuedHandScanCard | null = null,
    ) => {
      const isDocumentScan = !!documentScanImages;
      const searchesLikeLiveVideo = fromLiveVideo || isDocumentScan;
      const orientationRef = isDocumentScan
        ? preferredDocumentScanOrientationRef
        : preferredOrientationRef;
      const {
        savedImageUrl,
        capturedBackImageUrl: scannedBackImageUrl,
        backMirrorAxis,
      } = documentScanImages ?? {};
      const canvas = displayCanvasRef.current;
      const cameraGeneration = cameraGenerationRef.current;
      if (!canvas) {
        isCapturingRef.current = false;
        updateStatus("scanning");
        return;
      }

      const pendingTiming = pendingTimingCaptureRef.current;
      pendingTimingCaptureRef.current = null;
      pendingTiming?.finishCapture("ok");
      const configuration = timingConfigurationRef.current;
      const timing = pendingTiming?.timing ?? (configuration.enabled && configuration.orgId
        ? createBrowserScanTiming(configuration.orgId, timingSessionRef.current) : undefined);
      let timingTransferred = false;
      let earlyRoute: EarlyRoutedScan | null = null;
      let isControlHandled = false;
      let isFoilGlintCancelled = false;
      let runningFoilGlint: RunningFoilGlintCheck | null = null;
      const isScanStillActive = () =>
        cameraGenerationRef.current === cameraGeneration &&
        statusRef.current !== "paused" &&
        statusRef.current !== "initializing" &&
        statusRef.current !== "error";
      const startFoilGlint = (
        cardContour: CardContour,
      ): RunningFoilGlintCheck | null => {
        const check = foilGlintCheckRef.current;
        const video = videoRef.current;
        if (!check || !video || !fromLiveVideo) return null;
        const lightingFrame =
          foilGlintFrameRef.current ?? document.createElement("canvas");
        foilGlintFrameRef.current = lightingFrame;
        lightingFrame.width = canvas.width;
        lightingFrame.height = canvas.height;
        const lightingContext = lightingFrame.getContext("2d", {
          willReadFrequently: true,
        });
        if (!lightingContext) return null;
        let isCancelled = false;
        return {
          detection: check
            .run(
              async () =>
                captureCardImageAtContour(
                  lightingFrame,
                  () =>
                    drawVideoFrame(
                      lightingContext,
                      video,
                      flipCameraRef.current,
                    ),
                  cardContour,
                  FOIL_GLINT_CARD_WIDTH,
                  FOIL_GLINT_CARD_HEIGHT,
                ),
              () =>
                !isCancelled && !isFoilGlintCancelled && isScanStillActive(),
            )
            .catch(() => null),
          cancel: () => {
            isCancelled = true;
          },
        };
      };
      const discardRunningFoilGlint = async () => {
        const running = runningFoilGlint;
        runningFoilGlint = null;
        running?.cancel();
        await running?.detection;
      };
      const stopFoilGlint = async () => {
        isFoilGlintCancelled = true;
        await discardRunningFoilGlint();
      };
      const isLastHandScanCardAgain = (card: PlayingCardWithDistance | null) =>
        queuedHandScanCard?.expectsDifferentCard === true &&
        card !== null &&
        lastHandScanCardIdRef.current === card.id;

      try {
        const workflowOutcome = await runScanWorkflow<HTMLCanvasElement, BrowserScanOutcome>({
          timing,
          controlStage: "during-identify",
          capture: async () => {
            if (fromLiveVideo) drawLatestVideoFrame();
            return canvas;
          },
          readControl: readScannerControlCode,
          applyControl: async (command) => {
            await stopFoilGlint();
            isControlHandled = true;
            lastScannedCardIdRef.current = null;
            lastHandScanCardIdRef.current = null;
            onControlCodeRef.current?.(command);
            if (statusRef.current !== "paused") updateStatus("scanning");
          },
          identify: async (_frame, offerEarlyRoute) => {
            const {
              card,
              alternativeMatches,
              debugImageUrl,
              fullResolutionImageUrl,
              detectedContour,
              vectorizedOn,
              dewarpedCardImage,
              matched,
              noMatch,
              matchedOrientation,
            } = await searchCardImageWithConsensus(
              canvas,
              fromLiveVideo ? drawLatestVideoFrame : () => {},
              contour,
              {
                collectionGuid: pileScopeRef.current
                  ? undefined
                  : activeCollectionGuidRef.current,
                pileScope: pileScopeRef.current ?? undefined,
                preferredSetCodes: preferredSetCodesRef.current,
                preferredFoilType: preferredFoilTypeRef.current,
                matchGameKeys: matchGameKeysRef.current,
              },
              ocrModeRef.current,
              queuedHandScanCard ? DEFAULT_MATCHES_NEEDED : matchesNeededRef.current,
              isDocumentScan || checkBothOrientationsRef.current,
              gameKeyRef.current,
              searchesLikeLiveVideo ? orientationRef.current : null,
              documentScanImages?.cardContour ?? null,
              {
                settledCapture,
                onCardLocated:
                  fromLiveVideo && matchesNeededRef.current <= 1
                    ? (cardContour) => {
                        if (isFoilGlintCancelled || runningFoilGlint)
                          return;
                        runningFoilGlint = startFoilGlint(cardContour);
                      }
                    : undefined,
                timing,
                routesEarlyBeforeEveryScanText: !readsPrintedLanguageEveryScanRef.current,
                savesFullResolutionPhoto: !isDocumentScan && savesFullResolutionPhotoRef.current,
                captureFullResolutionFrame: fromLiveVideo
                  ? () => captureFullResolutionFrameInto(captureFullResolutionFrameRef)
                  : undefined,
                onImageMatchBeforeText: searchesLikeLiveVideo
                  ? (provisional) =>
                      offerEarlyRoute({
                        card: provisional.card,
                        alternativeMatches: provisional.alternativeMatches,
                        debugImageUrl: provisional.debugImageUrl,
                        capturedImageUrl: provisional.debugImageUrl,
                        capturedBackImageUrl: undefined,
                        vectorizedOn: provisional.vectorizedOn,
                        dewarpedCardImage: null,
                        detectedContour: null,
                        matched: provisional.matched,
                        noMatch: provisional.noMatch,
                      })
                  : undefined,
              },
            );
            const images = fullResolutionImageUrl
              ? { capturedImageUrl: fullResolutionImageUrl, capturedBackImageUrl: undefined }
              : await orientDocumentScanImages(
                  savedImageUrl,
                  scannedBackImageUrl,
                  matched ? debugImageUrl : null,
                  debugImageUrl,
                  backMirrorAxis,
                );
            if (!isControlHandled) {
              if (searchesLikeLiveVideo && matchedOrientation)
                orientationRef.current = matchedOrientation;
              setDebugImageUrl(debugImageUrl);
              capturedImageUrlRef.current = images.capturedImageUrl;
              capturedBackImageUrlRef.current = images.capturedBackImageUrl;
              vectorizedOnRef.current = vectorizedOn;

              outlineAnimator.cancel();
              const overlayCtx = overlayCanvasRef.current?.getContext("2d");
              if (overlayCtx && canvas.width && canvas.height) {
                overlayCtx.clearRect(0, 0, canvas.width, canvas.height);
                if (detectedContour) {
                  drawDetectionOverlay(overlayCtx, {
                    detected: true,
                    contour: detectedContour,
                    confidence: 1,
                  });
                }
              }
            }

            return {
              card,
              alternativeMatches,
              debugImageUrl,
              capturedImageUrl: images.capturedImageUrl ?? undefined,
              capturedBackImageUrl: images.capturedBackImageUrl,
              vectorizedOn,
              dewarpedCardImage,
              detectedContour,
              matched,
              noMatch,
            };
          },
          ...(fromLiveVideo &&
            secondAttemptSettingsRef.current && {
              secondAttempt: {
                ...secondAttemptSettingsRef.current,
                isAmbiguous: (outcome) =>
                  outcome.matched?.lowConfidenceMatch === true,
                hold: async (outcome, reason) => {
                  resolveSecondAttemptRef.current?.("stopped");
                  await discardRunningFoilGlint();
                  playDingSound();
                  playLedRuleEvent(reason === "unidentified" ? "noMatch" : "attention");
                  const choice = await new Promise<ScanSecondAttemptChoice>(
                    (resolve) => {
                      resolveSecondAttemptRef.current = resolve;
                      setSecondAttemptHold({
                        reason,
                        cardName: outcome.card?.name ?? null,
                      });
                    },
                  );
                  if (choice === "stopped" && statusRef.current !== "paused")
                    updateStatus("paused");
                  return choice;
                },
              },
            }),
          card: (outcome) => outcome.card,
          routeEarly: (provisional) => {
            if (
              !provisional.card ||
              !provisional.matched ||
              (checkDuplicate &&
                (!allowDuplicates || holdsRepeatCards()) &&
                !skipDuplicateCheckRef.current)
            )
              return false;
            earlyRoute =
              onRouteEarlyRef.current?.(
                [provisional.card, ...provisional.alternativeMatches],
                provisional.matched,
              timing,
              ) ?? null;
            return earlyRoute !== null;
          },
          isRemoval: () => isRemovalRef.current?.() ?? false,
          remove: async (outcome) => {
            await stopFoilGlint();

            if (isLastHandScanCardAgain(outcome.card)) {
              if (statusRef.current !== "paused") updateStatus("scanning");
              return;
            }
            lastHandScanCardIdRef.current = outcome.card?.id ?? null;
            if (outcome.card && dingsAfterEveryScanRef.current) playScanDoneDingSound();

            onRemovalRef.current?.(
              outcome.card ? [outcome.card, ...outcome.alternativeMatches] : [],
            );
            if (statusRef.current !== "paused") updateStatus("scanning");
          },
          isDuplicate: (card) =>
            isLastHandScanCardAgain(card) ||
            (checkDuplicate &&
              (!allowDuplicates || holdsRepeatCards()) &&
              !skipDuplicateCheckRef.current &&
              lastScannedCardIdRef.current === card.id),
          duplicate: async (outcome) => {
            await stopFoilGlint();

            if (isLastHandScanCardAgain(outcome.card)) {
              if (statusRef.current !== "paused") updateStatus("scanning");
              return;
            }
            setDuplicateCard(outcome.card);
            playLedRuleEvent("duplicate");
            if (statusRef.current !== "paused") updateStatus("duplicate");
          },
          refineFoil: async (outcome) => {
            const cardContour = outcome.detectedContour;
            const startedDuringIdentify = runningFoilGlint;
            runningFoilGlint = null;
            const needsFoilGlint =
              !!outcome.card &&
              !!outcome.matched &&
              !!cardContour &&
              (foilGlintCheckRef.current?.isNeededFor(
                outcome.card,
                outcome.matched.diagnostics.printedFoilMarker,
              ) ??
                false);
            if (!needsFoilGlint) startedDuringIdentify?.cancel();
            const detectionFromIdentify =
              (await startedDuringIdentify?.detection) ?? null;
            const glintDetection = !needsFoilGlint
              ? null
              : (detectionFromIdentify ??
                (cardContour
                  ? ((await startFoilGlint(cardContour)?.detection) ?? null)
                  : null));
            if (needsFoilGlint && !glintDetection)
              scanLog("[foil-glint] no glint result, saving the card without a foil check");
            if (glintDetection && outcome.matched)
              return {
                ...outcome,
                matched: {
                  ...outcome.matched,
                  diagnostics: {
                    ...outcome.matched.diagnostics,
                    foilDetection: glintDetection,
                  },
                },
              };
            const canCheckFoil =
              fromLiveVideo &&
              outcome.card &&
              outcome.matched &&
              outcome.dewarpedCardImage;
            const captureFoilCheckImage = () =>
              captureDewarpedCardImage(canvas, drawLatestVideoFrame);
            const lighting =
              canCheckFoil &&
              outcome.dewarpedCardImage &&
              outcome.card &&
              comesInFoilAndPlain(outcome.card)
                ? await checkFoilByLightingRef.current?.(
                    cardContour
                      ? async () =>
                          captureDewarpedCardImageAt(
                            canvas,
                            drawLatestVideoFrame,
                            cardContour,
                          )
                      : captureFoilCheckImage,
                    outcome.dewarpedCardImage,
                    outcome.matched?.diagnostics.printedFoilMarker?.marker ??
                      null,
                    isScanStillActive,
                  )
                : null;
            const foilLighting = lighting?.check ?? null;
            const foilDetection =
              (canCheckFoil && outcome.card && outcome.dewarpedCardImage
                ? await checkFoilByNudgeRef.current?.(
                    outcome.card,
                    captureFoilCheckImage,
                    outcome.dewarpedCardImage,
                    isScanStillActive,
                  )
                : null) ?? lighting?.detection ?? null;
            return (foilDetection || foilLighting) && outcome.matched
              ? {
                  ...outcome,
                  matched: {
                    ...outcome.matched,
                    diagnostics: {
                      ...outcome.matched.diagnostics,
                      ...(foilDetection ? { foilDetection } : {}),
                      ...(foilLighting ? { foilLighting } : {}),
                    },
                  },
                }
              : outcome;
          },
          matched: (outcome) => {
            if (!outcome.card) return;
            lastScannedCardIdRef.current = outcome.card.id;
            lastHandScanCardIdRef.current = outcome.card.id;
            if (dingsAfterEveryScanRef.current) playScanDoneDingSound();
            timingTransferred = !!onSearchResultsRef.current;
            onSearchResultsRef.current?.(
              [outcome.card, ...outcome.alternativeMatches],
              outcome.capturedImageUrl,
              outcome.vectorizedOn,
              outcome.matched ?? undefined,
              outcome.capturedBackImageUrl,
              earlyRoute ?? undefined,
              timing,
            );
            if (statusRef.current !== "paused") updateStatus("scanning");
          },
          unmatched: async (outcome) => {
            await stopFoilGlint();
            lastHandScanCardIdRef.current = null;
            playDingSound();
            timingTransferred = !!onNoMatchRef.current;
            onNoMatchRef.current?.(
              outcome.capturedImageUrl,
              outcome.vectorizedOn,
              outcome.noMatch ?? undefined,
              outcome.capturedBackImageUrl,
              timing,
            );
            if (statusRef.current !== "paused") updateStatus("no-match");
          },
        });
        if (!timingTransferred) timing?.finish(workflowOutcome);
      } catch (err) {
        timing?.finish("failed");
        handleErrorRef.current(
          err instanceof Error ? err.message : t("scanEngine.searchFailed"),
        );
      } finally {
        await stopFoilGlint();
        isCapturingRef.current = false;
        if (cardArrivedWhileCapturingRef.current) {
          cardArrivedWhileCapturingRef.current = false;
          captureCardRef.current();
        }
        captureQueuedHandScanCardRef.current();
      }
    },
    [
      updateStatus,
      allowDuplicates,
      drawLatestVideoFrame,
      captureFullResolutionFrameInto,
      outlineAnimator,
      playLedRuleEvent,
      t,
    ],
  );

  const discardQueuedHandScanCards = useCallback(() => {
    for (const { settled } of queuedHandScanCardsRef.current)
      releaseCanvases([settled.frame, settled.fullResolutionFrame]);
    queuedHandScanCardsRef.current = [];
    handScanCardTracker.reset();
  }, [handScanCardTracker]);

  captureQueuedHandScanCardRef.current = () => {
    if (isCapturingRef.current || queuedHandScanCardsRef.current.length === 0)
      return;
    if (statusRef.current === "error" || isAtScanLimitRef.current) {
      discardQueuedHandScanCards();
      return;
    }
    const queued = queuedHandScanCardsRef.current.shift()!;
    isCapturingRef.current = true;
    setDuplicateCard(null);
    if (statusRef.current !== "paused") updateStatus("searching");
    void performCapture(true, null, true, undefined, queued.settled, queued).finally(
      () =>
        releaseCanvases([
          queued.settled.frame,
          queued.settled.fullResolutionFrame,
        ]),
    );
  };

  useEffect(() => {
    if (!isTrackingHandScannedCards) return;
    return discardQueuedHandScanCards;
  }, [isTrackingHandScannedCards, stream, discardQueuedHandScanCards]);

  useEffect(
    () => () => {
      for (const ref of [settleFrameRef, sharpestSettleFrameRef, settleFullResolutionFrameRef, captureFullResolutionFrameRef, handScanFrameRef, handScanFullResolutionFrameRef]) {
        if (ref.current) releaseCanvases([ref.current]);
        ref.current = null;
      }
    },
    [],
  );

  useEffect(() => {
    const redrawForVisibility = () => previewLoopRef.current?.drawNow();
    redrawForVisibility();
    document.addEventListener("visibilitychange", redrawForVisibility);
    return () =>
      document.removeEventListener("visibilitychange", redrawForVisibility);
  }, [isActiveStation]);

  useEffect(() => {
    if (!stream) return;

    cameraGenerationRef.current += 1;
    sharpnessBaseline.reset();
    handScanSharpnessBaseline.reset();
    let cancelled = false;
    let stopObservingResize: () => void = () => {};
    const video = videoRef.current;
    if (!video) return;

    updateStatus("initializing");
    video.srcObject = stream;

    (async () => {
      try {
        await video.play();
        if (cancelled) return;

        const frameSize = liveScanFrameSize(video.videoWidth, video.videoHeight);
        for (const ref of [displayCanvasRef, overlayCanvasRef]) {
          if (ref.current) {
            ref.current.width = frameSize.width;
            ref.current.height = frameSize.height;
          }
        }

        const fit = () =>
          fitCanvasesToContainer(
            [displayCanvasRef.current, overlayCanvasRef.current],
            frameSize.width,
            frameSize.height,
            rotatedRef.current,
          );
        fit();
        stopObservingResize = observeContainerResize(
          displayCanvasRef.current,
          fit,
        );

        updateStatus("paused");
        previewLoopRef.current = startVideoPreviewLoop({
          video,
          drawFrame: () => {
            const displayCtx = displayCanvasRef.current?.getContext("2d");
            if (!displayCtx) return false;
            drawVideoFrame(displayCtx, video, flipCameraRef.current);
            return true;
          },
          isForeground: () =>
            isActiveStationRef.current &&
            document.visibilityState === "visible",
        });
      } catch (err) {
        if (!cancelled) {
          handleErrorRef.current(
            err instanceof Error
              ? err.message
              : tRef.current("scanEngine.videoStartFailed"),
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      cameraGenerationRef.current += 1;
      stopObservingResize();
      outlineAnimator.cancel();
      previewLoopRef.current?.stop();
      previewLoopRef.current = null;
      const pendingTiming = pendingTimingCaptureRef.current;
      pendingTimingCaptureRef.current = null;
      pendingTiming?.finishCapture("failed");
      pendingTiming?.timing.finish("stopped");
      settleWatchRunRef.current += 1;
      if (settleWatchTimerRef.current) {
        clearTimeout(settleWatchTimerRef.current);
        settleWatchTimerRef.current = null;
      }
      if (settleTimeoutRef.current) {
        clearTimeout(settleTimeoutRef.current);
        settleTimeoutRef.current = null;
        isCapturingRef.current = false;
      }
      video.srcObject = null;
    };
  }, [stream, updateStatus, outlineAnimator, sharpnessBaseline, handScanSharpnessBaseline]);

  const liveDetectingRef = useRef(false);
  useEffect(() => {
    if (!stream) return;
    let lastDetectionStartedAt = 0;

    const intervalId = setInterval(() => {
      if (
        isTrackingHandScannedCards &&
        !handScanCardTracker.needsFastObservation() &&
        Date.now() - lastDetectionStartedAt < SCANNER_LIVE_DETECTION_INTERVAL_MS
      )
        return;
      if (liveDetectingRef.current || getOnnxRuntimeFailure()) return;
      if (settleTimeoutRef.current !== null) return;
      const outlineVisible = stationIsVisible();
      if (!outlineVisible || statusRef.current === "paused") {
        clearLiveOutline();
      }
      if (!isTrackedStatus()) return;
      if (!outlineVisible && !autoCaptureRef.current) return;

      const canvas = displayCanvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      if (!canvas || !overlayCanvas || !canvas.width || !canvas.height) return;
      if (!outlineVisible) drawLatestVideoFrame();

      liveDetectingRef.current = true;
      lastDetectionStartedAt = Date.now();
      (isTrackingHandScannedCards
        ? detectHandScannedCard(canvas)
        : detectCardCorners(canvas)
      )
        .then((detection) => {
          if (!isTrackedStatus()) return;
          if (autoCaptureRef.current && !isTrackingHandScannedCards)
            trackHandScan(detection, canvas);
          if (
            (!isTrackingHandScannedCards &&
              !LIVE_DETECTION_STATUSES.includes(statusRef.current)) ||
            statusRef.current === "paused" ||
            !stationIsVisible()
          ) {
            return;
          }
          outlineAnimator.setTarget(
            detection.cardPresent ? detection.contour : null,
          );
          liveOutlineShownRef.current = detection.cardPresent;
        })
        .catch((err) => {
          if (!getOnnxRuntimeFailure()) {
            console.error("[scanner] live detection failed:", err);
          }
        })
        .finally(() => {
          liveDetectingRef.current = false;
        });
    }, isTrackingHandScannedCards
      ? HAND_SCAN_OBSERVATION_INTERVAL_MS
      : SCANNER_LIVE_DETECTION_INTERVAL_MS);

    async function detectHandScannedCard(canvas: HTMLCanvasElement) {
      const cameraGeneration = cameraGenerationRef.current;
      drawLatestVideoFrame();
      const frame = copyFrameInto(
        (handScanFrameRef.current ??= document.createElement("canvas")),
        canvas,
      );
      const fullResolutionFrame = handScanCardTracker.isWaitingForStillCard()
        ? captureFullResolutionFrameInto(handScanFullResolutionFrameRef)
        : null;
      const detection = await detectCardCorners(frame);
      if (
        cameraGenerationRef.current !== cameraGeneration ||
        !isTrackedStatus()
      )
        return detection;
      const pixels = handScanTrackingPixels(frame);
      if (!pixels) return detection;
      const capture = handScanCardTracker.update({
        contour: detection.cardPresent ? detection.contour : null,
        frameWidth: frame.width,
        frameHeight: frame.height,
        sharpness: detection.sharpness,
        fingerprintAt: (contour) =>
          cardFingerprint(pixels, contour, frame.width, frame.height),
        canCapture:
          !isAtScanLimitRef.current &&
          statusRef.current !== "paused" &&
          queuedHandScanCardsRef.current.length < HAND_SCAN_MAX_QUEUED_CARDS,
      });
      if (!capture) return detection;
      handScanFrameRef.current = null;
      if (fullResolutionFrame) handScanFullResolutionFrameRef.current = null;
      queuedHandScanCardsRef.current.push({
        settled: { frame, detection, fullResolutionFrame },
        expectsDifferentCard: capture.expectsDifferentCard,
      });
      captureQueuedHandScanCardRef.current();
      return detection;
    }

    function stationIsVisible() {
      return (
        isActiveStationRef.current && document.visibilityState === "visible"
      );
    }

    function clearLiveOutline() {
      if (!liveOutlineShownRef.current) return;
      liveOutlineShownRef.current = false;
      outlineAnimator.setTarget(null);
    }

    function isTrackedStatus() {
      if (isTrackingHandScannedCards)
        return HAND_SCAN_CARD_TRACKING_STATUSES.includes(statusRef.current);
      return autoCaptureRef.current
        ? HAND_SCAN_TRACKING_STATUSES.includes(statusRef.current)
        : LIVE_DETECTION_STATUSES.includes(statusRef.current);
    }

    function cardChangedSinceCapture(
      contour: CardContour,
      canvas: HTMLCanvasElement,
    ) {
      const capturedContour = handScanCapturedContourRef.current;
      if (!capturedContour) return true;
      const rearmShift =
        Math.max(canvas.width, canvas.height) * HAND_SCAN_REARM_SHIFT_RATIO;
      if (maxCornerShift(capturedContour, contour) > rearmShift) return true;
      const capturedFingerprint = handScanCapturedFingerprintRef.current;
      const fingerprint = contourFingerprint(canvas, contour);
      return (
        !!capturedFingerprint &&
        !!fingerprint &&
        fingerprintDistance(capturedFingerprint, fingerprint) >
          HAND_SCAN_REARM_FINGERPRINT_DIFF
      );
    }

    function trackHandScan(
      detection: CornerDetection,
      canvas: HTMLCanvasElement,
    ) {
      if (!detection.cardPresent || !detection.contour) {
        handScanStableTicksRef.current = 0;
        handScanLastContourRef.current = null;
        handScanAbsentTicksRef.current++;
        if (handScanAbsentTicksRef.current >= HAND_SCAN_REMOVAL_TICKS)
          handScanArmedRef.current = true;
        return;
      }
      handScanAbsentTicksRef.current = 0;
      const previous = handScanLastContourRef.current;
      handScanLastContourRef.current = detection.contour;
      if (
        !handScanArmedRef.current &&
        SCANNABLE_STATUSES.includes(statusRef.current) &&
        cardChangedSinceCapture(detection.contour, canvas)
      ) {
        handScanArmedRef.current = true;
      }
      if (
        !handScanArmedRef.current ||
        !SCANNABLE_STATUSES.includes(statusRef.current)
      ) {
        handScanStableTicksRef.current = 0;
        return;
      }
      const maxShift =
        Math.max(canvas.width, canvas.height) *
        HAND_SCAN_MAX_CORNER_SHIFT_RATIO;
      const isStill =
        previous !== null &&
        maxCornerShift(previous, detection.contour) <= maxShift;
      handScanStableTicksRef.current = isStill
        ? handScanStableTicksRef.current + 1
        : 0;
      if (handScanStableTicksRef.current < HAND_SCAN_STABLE_TICKS) return;
      handScanStableTicksRef.current = 0;
      handScanArmedRef.current = false;
      handScanCapturedContourRef.current = detection.contour;
      handScanCapturedFingerprintRef.current = contourFingerprint(
        canvas,
        detection.contour,
      );
      captureCardRef.current();
    }

    return () => clearInterval(intervalId);
  }, [
    stream,
    outlineAnimator,
    drawLatestVideoFrame,
    captureFullResolutionFrameInto,
    handScanCardTracker,
    isTrackingHandScannedCards,
  ]);

  const handleForceAddDuplicate = useCallback(() => {
    if (duplicateCard) {
      onSearchResultsRef.current?.(
        [duplicateCard],
        capturedImageUrlRef.current ?? undefined,
        vectorizedOnRef.current,
        undefined,
        capturedBackImageUrlRef.current,
      );
      setDuplicateCard(null);
      updateStatus("scanning");
    }
  }, [duplicateCard, updateStatus]);

  const showStillImage = useCallback(
    (
      image: CanvasImageSource,
      width: number,
      height: number,
      contourForImage: CardContour | null,
    ): CardContour | null => {
      const canvas = displayCanvasRef.current;
      if (!canvas) return null;
      const overlayCanvas = overlayCanvasRef.current;

      canvas.width = width;
      canvas.height = height;
      if (overlayCanvas) {
        overlayCanvas.width = width;
        overlayCanvas.height = height;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(image, 0, 0);
      setHasStillPhoto(true);

      const contour =
        contourForImage ??
        getDefaultCardContour(
          canvas.width,
          canvas.height,
          scanRegionRef.current,
        );

      outlineAnimator.cancel();
      const overlayCtx = overlayCanvas?.getContext("2d");
      if (overlayCanvas && overlayCtx) {
        overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
        drawDetectionOverlay(overlayCtx, {
          detected: true,
          contour,
          confidence: 1,
        });
      }

      const container = canvas.parentElement;
      if (container) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const scale = Math.max(cw / canvas.width, ch / canvas.height);
        const cssW = Math.round(canvas.width * scale);
        const cssH = Math.round(canvas.height * scale);
        for (const el of [canvas, overlayCanvas]) {
          if (!el) continue;
          el.style.width = `${cssW}px`;
          el.style.height = `${cssH}px`;
          el.style.left = `${(cw - cssW) / 2}px`;
          el.style.top = `${(ch - cssH) / 2}px`;
        }
      }

      return contour;
    },
    [outlineAnimator],
  );

  const drawImageToCanvas = useCallback(
    (dataUrl: string): Promise<CardContour | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () =>
          resolve(
            showStillImage(img, img.naturalWidth, img.naturalHeight, null),
          );
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      }),
    [showStillImage],
  );

  const captureDocumentScannerPageThenSearch = useCallback(
    async (checkDuplicate: boolean) => {
      const pages = takeDocumentScannerPages();
      if (!pages) {
        isCapturingRef.current = false;
        handleErrorRef.current(t("scanEngine.documentScannerNoPage"));
        return;
      }
      const dpi = pages.dpi ?? SCANNER_HELPER_DPI;
      const processed = await (async () => {
        try {
          const source = await drawScanPageCardRegion(
            pages.face,
            undefined,
            pages.detectsCardOnce,
          ).catch(() => null);
          if (!source) return null;
          if (source.cardContourOnPage) pages.reportCardPosition?.(source.cardContourOnPage);
          const savedImageUrl = source.cardContourOnPage
            ? await scanPageCardCropDataUrl(pages.face, source.cardContourOnPage, dpi)
            : await scanPageImageDataUrl(pages.face);
          const backSide = pages.otherSide
            ? await scanPageCardImageDataUrl(
                pages.otherSide,
                source.cardContourOnPage && pages.otherSideMirrorAxis
                  ? { cardOnPage: source.cardContourOnPage, mirrorAxis: pages.otherSideMirrorAxis }
                  : undefined,
                dpi,
              )
            : null;
          return { source, savedImageUrl, backSide };
        } finally {
          releaseDocumentScannerPages(pages);
        }
      })();
      if (!processed) {
        isCapturingRef.current = false;
        handleErrorRef.current(t("scanEngine.documentScannerPageUnreadable"));
        return;
      }
      const { source, savedImageUrl, backSide } = processed;
      const contour = showStillImage(
        source.canvas,
        source.canvas.width,
        source.canvas.height,
        source.imageContour,
      );
      releaseCanvases([source.canvas]);
      await performCapture(checkDuplicate, contour, false, {
        savedImageUrl,
        capturedBackImageUrl: backSide?.imageUrl,
        backMirrorAxis: backSide?.mirrorAxis ?? pages.otherSideMirrorAxis,
        cardContour: source.cardContour,
      });
    },
    [takeDocumentScannerPages, showStillImage, performCapture, t],
  );

  const capturePhonePhotoThenSearch = useCallback(
    (checkDuplicate: boolean, maxCardSettleWaitMs = 0) => {
      requestPhoneCapture({ maxCardSettleWaitMs }).then(async (dataUrl) => {
        if (!dataUrl) {
          isCapturingRef.current = false;
          handleErrorRef.current(t("scanEngine.phoneCaptureFailed"));
          return;
        }
        if (statusRef.current === "settling") updateStatus("searching");
        const contour = await drawImageToCanvas(dataUrl);
        performCapture(checkDuplicate, contour, false);
      });
    },
    [requestPhoneCapture, drawImageToCanvas, performCapture, updateStatus, t],
  );

  const handleForceScan = useCallback(() => {
    if (
      isCapturingRef.current ||
      isAtScanLimitRef.current ||
      !SCANNABLE_STATUSES.includes(statusRef.current)
    )
      return;

    isCapturingRef.current = true;
    handScanCardTracker.acceptCurrentCard();
    updateStatus("searching");
    setDuplicateCard(null);

    if (cameraSource === "phone") {
      capturePhonePhotoThenSearch(false);
      return;
    }

    if (cameraSource === "document-scanner") {
      void captureDocumentScannerPageThenSearch(false);
      return;
    }

    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    performCapture(
      false,
      getDefaultCardContour(canvas.width, canvas.height, scanRegionRef.current),
      true,
    );
  }, [
    updateStatus,
    performCapture,
    cameraSource,
    capturePhonePhotoThenSearch,
    captureDocumentScannerPageThenSearch,
    handScanCardTracker,
  ]);

  const snapshotSettleFrame = useCallback((canvas: HTMLCanvasElement) => {
    try {
      settleFrameRef.current ??= document.createElement("canvas");
      return copyFrameInto(settleFrameRef.current, canvas);
    } catch {
      return null;
    }
  }, []);

  const watchForSettledCard = useCallback(
    (
      onSettled: (settled: SettledCardCapture | null) => void,
      earliestCaptureAtMs: number,
    ) => {
      const run = ++settleWatchRunRef.current;
      const isCurrent = () =>
        settleWatchRunRef.current === run && settleTimeoutRef.current !== null;
      settleTracker.reset();
      sharpestSettledCaptureRef.current = null;
      const checkFrame = async () => {
        settleWatchTimerRef.current = null;
        const canvas = displayCanvasRef.current;
        if (!isCurrent() || !canvas || getOnnxRuntimeFailure()) return;
        let isSettled: boolean;
        let settled: SettledCardCapture | null = null;
        try {
          drawLatestVideoFrame();
          const settlesOnThisFrame = settleTracker.settlesOnNextStillFrame();
          const frame = snapshotSettleFrame(canvas);
          const fullResolutionFrame = frame && settlesOnThisFrame
            ? captureFullResolutionFrameInto(settleFullResolutionFrameRef)
            : null;
          const detection = await detectCardCorners(frame ?? canvas);
          if (!isCurrent()) return;
          isSettled = settleTracker.observe(
            detection,
            Math.max(canvas.width, canvas.height),
          );
          if (frame && detection.cardPresent && detection.contour) {
            settled = { frame, detection, fullResolutionFrame };
            const sharpest = sharpestSettledCaptureRef.current;
            if (
              !sharpest ||
              (detection.sharpness ?? 0) >= (sharpest.detection.sharpness ?? 0)
            ) {
              settleFrameRef.current = sharpestSettleFrameRef.current;
              sharpestSettleFrameRef.current = frame;
              sharpestSettledCaptureRef.current = settled;
            }
          }
          if (
            isActiveStationRef.current &&
            document.visibilityState === "visible"
          ) {
            outlineAnimator.setTarget(
              detection.cardPresent ? detection.contour : null,
            );
            liveOutlineShownRef.current = detection.cardPresent;
          }
        } catch {
          return;
        }
        const msUntilCaptureAllowed = earliestCaptureAtMs - Date.now();
        if (isSettled && msUntilCaptureAllowed <= 0) {
          onSettled(settled);
          return;
        }
        settleWatchTimerRef.current = setTimeout(
          () => void checkFrame(),
          isSettled
            ? Math.min(CARD_SETTLE_POLL_INTERVAL_MS, msUntilCaptureAllowed)
            : CARD_SETTLE_POLL_INTERVAL_MS,
        );
      };
      void checkFrame();
    },
    [
      settleTracker,
      drawLatestVideoFrame,
      outlineAnimator,
      snapshotSettleFrame,
      captureFullResolutionFrameInto,
    ],
  );

  const captureCard = useCallback(() => {
    if (
      isCapturingRef.current ||
      isAtScanLimitRef.current ||
      !SCANNABLE_STATUSES.includes(statusRef.current)
    )
      return;

    isCapturingRef.current = true;
    const timingConfiguration = timingConfigurationRef.current;
    const feedTiming = cameraSource === "document-scanner" ? pendingFeedTimingRef.current : null;
    pendingFeedTimingRef.current = null;
    if (timingConfiguration.enabled && timingConfiguration.orgId) {
      const timing =
        feedTiming ?? createBrowserScanTiming(timingConfiguration.orgId, timingSessionRef.current);
      pendingTimingCaptureRef.current = { timing, finishCapture: timing.start("captureAndSettle") };
    }

    if (cameraSource === "document-scanner") {
      updateStatus("searching");
      void captureDocumentScannerPageThenSearch(true);
      return;
    }

    updateStatus("settling");

    if (cameraSource === "phone") {
      const phoneWaitsForCardToSettle = phoneCapturesWhenCardSettlesRef.current;
      settleTimeoutRef.current = setTimeout(() => {
        settleTimeoutRef.current = null;
        if (!phoneWaitsForCardToSettle) updateStatus("searching");
        capturePhonePhotoThenSearch(
          true,
          phoneWaitsForCardToSettle ? captureStillCardTimeoutMsRef.current : 0,
        );
      }, captureSettleDelayMsRef.current);
      return;
    }

    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const contour = getDefaultCardContour(
      canvas.width,
      canvas.height,
      scanRegionRef.current,
    );
    const captureSettledCard = (settled: SettledCardCapture | null) => {
      if (settleTimeoutRef.current === null) return;
      clearTimeout(settleTimeoutRef.current);
      settleTimeoutRef.current = null;
      updateStatus("searching");
      performCapture(true, contour, true, undefined, settled);
    };
    const settleDelayMs = captureSettleDelayMsRef.current;
    settleTimeoutRef.current = setTimeout(
      () => {
        const sharpest = sharpestSettledCaptureRef.current;
        captureSettledCard(
          sharpest ? { ...sharpest, fullResolutionFrame: null } : null,
        );
      },
      settleDelayMs + captureStillCardTimeoutMsRef.current,
    );
    watchForSettledCard(captureSettledCard, Date.now() + settleDelayMs);
  }, [
    updateStatus,
    performCapture,
    cameraSource,
    capturePhonePhotoThenSearch,
    captureDocumentScannerPageThenSearch,
    watchForSettledCard,
  ]);
  captureCardRef.current = captureCard;

  const captureArrivedCard = useCallback(() => {
    if (isCapturingRef.current) {
      cardArrivedWhileCapturingRef.current = true;
      return;
    }
    captureCardRef.current();
  }, []);

  const handleSkipDuplicate = useCallback(() => {
    setDuplicateCard(null);
    updateStatus("scanning");
  }, [updateStatus]);

  const handleStopCamera = useCallback(() => {
    resolveSecondAttempt("stopped");
    cameraGenerationRef.current += 1;
    stopCamera();
  }, [stopCamera, resolveSecondAttempt]);

  const handlePause = useCallback(() => {
    setDuplicateCard(null);
    updateStatus("paused");
  }, [updateStatus]);

  const handleResume = useCallback(() => {
    updateStatus("scanning");
  }, [updateStatus]);

  const handleRetryError = useCallback(async () => {
    setErrorMessage("");
    if (cameraSource === "phone") {
      updateStatus(
        phonePairingStatus === "connected" ? "paused" : "initializing",
      );
      return;
    }
    try {
      await retryCamera();
    } catch {
      handleErrorRef.current(t("scanEngine.cameraReinitFailed"));
    }
  }, [retryCamera, t, cameraSource, phonePairingStatus, updateStatus]);

  return {
    status,
    errorMessage,
    duplicateCard,
    debugImageUrl,
    videoRef,
    displayCanvasRef,
    overlayCanvasRef,
    captureCard,
    captureArrivedCard,
    handleForceAddDuplicate,
    handleForceScan,
    handleSkipDuplicate,
    handlePause,
    handleResume,
    handleRetryError,
    handleStopCamera,
    secondAttemptHold,
    resolveSecondAttempt,
    isCameraActive:
      cameraSource === "phone"
        ? phonePairingStatus === "connected"
        : cameraStatus === "ready",
    cameras,
    selectedCameraId,
    selectCamera,
    allowDuplicates,
    setAllowDuplicates,
    cameraSource,
    phonePairingStatus,
    phonePairingUrl,
    startPhonePairing,
    stopPhonePairing,
    hasStillPhoto,
    isAtScanLimit,
    beginDocumentScannerFeedTiming,
    measureDocumentScannerCardLanding,
  };
}
