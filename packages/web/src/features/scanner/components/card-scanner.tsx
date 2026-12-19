import { ScanPhoto } from "@/components/scan-photo";
import { useDevice } from "@/features/calibration/api/use-device";
import { StaleDeviceDialog } from "@/components/stale-device-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useCollections } from "@/features/collections/api/use-collections";
import { reportSerialEvent } from "@/features/notifications/api/notification-settings";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { useCardScanner } from "@/features/scanner/api/use-card-scanner";
import { applyPiScanState } from "@/features/scanner/lib/pi-scan-store";
import { updatePiScanSettings } from "@/features/scanner/api/pi-scan-session";
import { feedCardFromDocumentScanner } from "@/features/scanner/lib/document-scanner-feed";
import { useFlatbedScan } from "@/features/scanner/api/use-flatbed-scan";
import { useStandaloneDocumentFeeder } from "@/features/scanner/api/use-standalone-document-feeder";
import { FlatbedPlacementDialog } from "@/features/scanner/components/flatbed-placement-dialog";
import { FeederCardSetupDialog } from "@/features/scanner/components/feeder-card-setup-dialog";
import { documentScanErrorMessage } from "@/features/scanner/lib/document-scan-errors";
import { releaseDocumentScannerPages } from "@/features/scanner/lib/scan-page-source";
import { usePiScanSession } from "@/features/scanner/api/use-pi-scan-session";
import {
  useLinkedPiScanTarget,
  usePiScanMode,
} from "@/features/scanner/api/use-pi-scan-mode";
import { piScanStatusText } from "@/features/scanner/lib/pi-scan-status";
import { useDesktopScannerControls } from "@/features/scanner/api/use-desktop-scanner-controls";
import { useFoilLightingCheck } from "@/features/scanner/api/use-foil-lighting-check";
import { useFoilGlintCheck } from "@/features/scanner/api/use-foil-glint-check";
import { useFoilNudgeCheck } from "@/features/scanner/api/use-foil-nudge-check";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useDocumentScanArchive } from "@/features/scanner/api/use-document-scan-archive";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { useScanPileCapture } from "@/features/scanner/api/use-scan-pile-capture";
import { useBinFillLevels } from "@/features/scanner/api/use-bin-fill-levels";
import { useSerial, useSerialMessage } from "@/features/scanner/api/use-serial";
import { useVerifyJam } from "@/features/scanner/api/use-verify-jam";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import { PhoneCameraPairingDialog } from "@/features/scanner/components/phone-camera-pairing-dialog";
import { ScannerControls } from "@/features/scanner/components/scanner-controls";
import { ScannerStatusBar } from "@/features/scanner/components/scanner-status-bar";
import { ScannerOverlay } from "@/features/scanner/components/scanner-overlay";
import { CameraConnectingOverlay } from "@/features/scanner/components/camera-connecting-overlay";
import { PiCameraPreview } from "@/features/scanner/components/pi-camera-preview";
import { EmptyBinToLocationDialog } from "@/features/storage/components/empty-bin-to-location-dialog";
import { RepackCompleteDialog } from "@/features/scanner/components/repack-complete-dialog";
import { useConnectWithStaleCheck } from "@/hooks/use-connect-with-stale-check";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHost } from "@/hooks/use-pi-host";
import { useRole } from "@/hooks/use-role";
import {
  DOCUMENT_SCANNER_EARLY_FEED_FLAG,
  DOCUMENT_SCANNER_SPEEDUPS_FLAG,
  PAUSE_WHEN_HIDDEN_STATUSES,
  PAUSED_AFTER_UNMATCHED_SCANS_TOAST_ID,
  PAUSED_TAB_HIDDEN_TOAST_ID,
  SESSION_TIMER_RUNNING_STATUSES,
  STATION_ATTENTION_FIXES,
  FEEDER_SETUP_PROMPT_FLAG,
} from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import type {
  CardScannerComponentProps,
  ScannerOverlayProps,
  ScanSecondAttemptHoldControls,
  SorterLedToggle,
} from "@/lib/interfaces/scanner";
import {
  consecutiveUnmatchedScansAfter,
  FEEDER_RESPONSE_TIMEOUT_MS,
  feedWithRetries,
  parseSerialReply,
  pausesForConsecutiveUnmatchedScans,
  type ScannerStatus,
  storesEmptiedBinCards,
} from "@magic-vault/shared";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { usePrefetchScanModels } from "@/features/scanner/api/use-scan-model-downloads";
import { useFeederConfig } from "@/features/calibration/api/use-feeder-config";
import { IconEye } from "@tabler/icons-react";
import { useStationAttentionLabel } from "@/features/scanner/api/use-station-attention-label";
import { useCallback, useEffect, useRef, useState } from "react";
import { useResetToNeutral } from "@/features/scanner/api/use-reset-to-neutral";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useOnnxRuntimeFailureToast } from "@/features/scanner/api/use-onnx-runtime-failure-toast";
import { useUnmatchedRateToast } from "@/features/scanner/api/use-unmatched-rate-toast";
import { useApplyScannerControlCode } from "@/features/scanner/api/use-apply-scanner-control-code";
import { useSupportPrompt } from "@/features/billing/api/use-support-prompt";
import { useNavigate } from "react-router-dom";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { EmptyBinOptions } from "@magic-vault/shared";
import { useIgnoreIrSensors } from "@/features/scanner/lib/ignore-ir-sensors";
import {
  useHandScan,
  useHandScanBins,
} from "@/features/scanner/lib/hand-scan";
import { isWebBluetoothSupported } from "@/lib/web-bluetooth";
import { PausedTabHiddenToastBody } from "@/features/scanner/components/paused-tab-hidden-toast-body";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { useSorterLedControl } from "@/features/scanner/api/use-sorter-led-control";

export function CardScanner({
  className,
  compact,
  controlsPosition = "bottom",
  controlsContainer,
  renderChrome,
}: CardScannerComponentProps) {
  const { t } = useTranslation("scanner");
  const toast = useStationToast();
  const navigate = useNavigate();
  const { isAdmin } = useRole();
  const isMobile = useIsMobile();
  const piHost = usePiHost();
  const piScanMode = usePiScanMode();
  const piRemote = piScanMode.hostMode;
  const linkedPiGuid = piScanMode.linkedPi?.guid ?? null;
  const previewRotated = !isMobile || piHost;
  const {
    addCard,
    routeCardEarly,
    addUnmatchedCard,
    autoFeed,
    setAutoFeed,
    registerCardArrivedHook,
    registerFeedSource,
    setPendingCardArrival,
    feedOneCard,
    registerPauseHook,
    registerResumeHook,
    pause,
    pauseForAttention,
    emergencyStop,
    resetAfterEmergencyStop,
    isEmergencyStopped,
    reportScannerError,
    attention,
    reopenAttention,
    isFeedHalted,
    clearFeedHalt,
    showJamToast,
    binLimitReached,
    resolveBinLimit,
    dismissBinLimit,
    fullBins,
    fullBinCount,
    emptyNextFullBin,
    emptyAllFullBins,
    dismissFullBins,
    setScannerRunning,
    lastRoutedBin,
  } = useScannedCards();
  const binFillLevels = useBinFillLevels();
  const binLimitCapacity =
    binFillLevels.find(
      (level) => level.binNumber === binLimitReached?.binNumber,
    )?.capacity ?? null;
  const { station, isActive } = useStation();
  const attentionLabel = useStationAttentionLabel();
  useLinkedPiScanTarget(piScanMode, isActive);
  const {
    setActiveStation,
    connectAnotherSorter,
    connectAnotherSorterCloud,
    canConnectAnotherSorter,
    sorterLimitReason,
  } = useStations();
  const {
    isConnected,
    isReady,
    sensorBlockedModule,
    reopenSensorBlockedToast,
    firmwareVersion,
    disconnect,
    sendTest,
    sendRequest,
    readIR,
  } = useSerial();
  const {
    documentScannerOptions,
    documentScannerMode,
    isSimulatedDocumentScanner,
    feedDocumentScannerCard,
    prefetchDocumentScannerCard,
    discardPrefetchedDocumentScannerCard,
    scanFlatbedCard,
    takeDocumentScannerPages,
    flatbedPlacement,
    isFeederCardSetupSaved,
  } = useCameraContext();
  const promptsFeederSetup = useFeatureFlag(FEEDER_SETUP_PROMPT_FLAG);
  const feederCardSetupPromptedRef = useRef<string | null>(null);
  const { t: tCards } = useTranslation("cards");
  const [flatbedPlacementOpen, setFlatbedPlacementOpen] = useState(false);
  const [feederCardSetupOpen, setFeederCardSetupOpen] = useState(false);
  const flatbedPlacementPromptedRef = useRef<string | null>(null);
  const { feederConfig } = useFeederConfig();
  const device = useDevice();
  const {
    connect,
    connectBluetooth,
    connectCloud,
    staleDialogOpen,
    onDismissStaleDialog,
    onRunTest,
    onCalibrateFirst,
  } = useConnectWithStaleCheck();
  const bluetoothSupported = isWebBluetoothSupported();
  const [isFeeding, setIsFeeding] = useState(false);
  const [isResettingSorter, setIsResettingSorter] = useState(false);
  const [isClearingDevice, setIsClearingDevice] = useState(false);
  const {
    resetToNeutral,
    handleResetToNeutral,
    isResetting: isResettingDevice,
  } = useResetToNeutral();
  const [phoneDialogOpen, setPhoneDialogOpen] = useState(false);
  const [handScan, setHandScan] = useHandScan();
  const [handScanBins, setHandScanBins] = useHandScanBins();
  const handScanActive = handScan && !isConnected;
  const { isRemoveModeActive, queueScannedCard, handleRemovalNoMatch } =
    useScanRemoval();
  const visibleLastRoutedBin = isRemoveModeActive ? null : lastRoutedBin;
  const { hasCatchAll, selectedSet } = useBinConfigs();
  const { activeCollection } = useCollections();
  const scanPile = useScanPile();
  const addScanToPile = useScanPileCapture(scanPile);
  const allowDuplicatesRef = useRef(true);
  const getAllowDuplicates = useCallback(() => allowDuplicatesRef.current, []);
  const piScan = usePiScanSession(getAllowDuplicates);
  const { setAutoFeed: setPiAutoFeed, startOrResume: startPiScan } = piScan;
  const scansIntoPile =
    isMobile &&
    scanPile.isEnabled &&
    !!scanPile.scope &&
    !isConnected &&
    !isRemoveModeActive &&
    !piHost &&
    !piRemote &&
    piScan.state.phase !== "running" &&
    piScan.state.phase !== "paused";
  const changeAutoFeed = useCallback(
    (enabled: boolean) => {
      setAutoFeed(enabled);
      setPiAutoFeed(enabled);
    },
    [setPiAutoFeed, setAutoFeed],
  );
  const piWaitingForFeed =
    piScan.state.phase === "running" &&
    !piScan.state.autoFeed &&
    piScan.state.activity == null;
  const { recordScanOutcome } = useUnmatchedRateToast();
  const isHandScanCardTrackingEnabled = useFeatureFlag("handScanCardTracking");
  const isHandScanDingEnabled = useFeatureFlag("handScanDing");
  const isHandScanRepeatTapEnabled =
    useFeatureFlag("handScanRepeatTap") && !isHandScanCardTrackingEnabled;
  const usesPhoneUnmatchedScanRules =
    useFeatureFlag("phoneUnmatchedScans") && isMobile;
  const consecutiveUnmatchedScansRef = useRef(0);
  const recordConsecutiveScanOutcome = (wasMatched: boolean) => {
    consecutiveUnmatchedScansRef.current = consecutiveUnmatchedScansAfter(
      consecutiveUnmatchedScansRef.current,
      wasMatched,
    );
    if (
      !usesPhoneUnmatchedScanRules ||
      !isReady ||
      !pausesForConsecutiveUnmatchedScans(consecutiveUnmatchedScansRef.current)
    )
      return;
    consecutiveUnmatchedScansRef.current = 0;
    pause();
    toast.info(t("cardScanner.pausedAfterUnmatchedScans.title"), {
      id: PAUSED_AFTER_UNMATCHED_SCANS_TOAST_ID,
      description: t("cardScanner.pausedAfterUnmatchedScans.description"),
    });
  };
  useOnnxRuntimeFailureToast();
  const setAllowDuplicatesRef = useRef<(allowDuplicates: boolean) => void>(
    () => {},
  );
  const applyControlCode = useApplyScannerControlCode(
    useCallback(
      (allowDuplicates: boolean) =>
        setAllowDuplicatesRef.current(allowDuplicates),
      [],
    ),
  );
  const checkFoilByNudge = useFoilNudgeCheck();
  const checkFoilByLighting = useFoilLightingCheck();
  const foilGlintCheck = useFoilGlintCheck();
  const archiveDocumentScan = useDocumentScanArchive();
  const {
    status,
    errorMessage,
    isCameraActive: isBrowserCameraActive,
    debugImageUrl,
    videoRef,
    displayCanvasRef,
    overlayCanvasRef,
    captureCard,
    captureArrivedCard,
    handleForceScan,
    handleForceAddDuplicate,
    duplicateCard,
    handlePause,
    handleResume,
    handleRetryError,
    handleStopCamera,
    secondAttemptHold: browserSecondAttemptHold,
    resolveSecondAttempt,
    cameras,
    selectedCameraId,
    selectCamera,
    allowDuplicates: browserAllowDuplicates,
    setAllowDuplicates: setBrowserAllowDuplicates,
    cameraSource,
    phonePairingStatus,
    phonePairingUrl,
    startPhonePairing,
    stopPhonePairing,
    hasStillPhoto,
    isAtScanLimit,
    beginDocumentScannerFeedTiming,
    measureDocumentScannerCardLanding,
  } = useCardScanner({
    pileScope: scansIntoPile ? scanPile.scope : null,
    onSearchResults: (
      cards,
      capturedImageUrl,
      vectorizedOn,
      details,
      capturedBackImageUrl,
      earlyRoute,
      timing,
    ) => {
      if (scansIntoPile && cards.length > 0) {
        addScanToPile(cards, capturedImageUrl, vectorizedOn, details, capturedBackImageUrl);
        timing?.finish("pile");
        return;
      }
      if (cards.length > 0) {
        recordScanOutcome(true);
        const placement = addCard(
          cards[0],
          capturedImageUrl,
          cards.slice(1),
          vectorizedOn,
          details,
          capturedBackImageUrl,
          earlyRoute,
          timing,
        );
        archiveDocumentScan(placement, {
          cardName: cards[0].name,
          frontImageUrl: capturedImageUrl,
          backImageUrl: capturedBackImageUrl,
        });
        recordConsecutiveScanOutcome(true);
      }
    },
    onNoMatch: (
      capturedImageUrl,
      vectorizedOn,
      details,
      capturedBackImageUrl,
      timing,
    ) => {
      if (scansIntoPile || (usesPhoneUnmatchedScanRules && handScanActive)) {
        timing?.finish("unmatched");
        return;
      }
      recordScanOutcome(false);
      const placement = addUnmatchedCard(
        capturedImageUrl,
        vectorizedOn,
        details,
        capturedBackImageUrl,
        timing,
      );
      archiveDocumentScan(placement, {
        cardName: null,
        frontImageUrl: capturedImageUrl,
        backImageUrl: capturedBackImageUrl,
      });
      recordConsecutiveScanOutcome(false);
    },
    onRouteEarly: routeCardEarly,
    isRemoval: () => isRemoveModeActive,
    onRemoval: (cards) => {
      if (cards.length > 0) queueScannedCard(cards[0], cards.slice(1));
      else handleRemovalNoMatch();
    },
    rotated: previewRotated,
    onControlCode: (command) => void applyControlCode(command),
    checkFoilByNudge: isRemoveModeActive ? undefined : checkFoilByNudge,
    checkFoilByLighting: isRemoveModeActive ? undefined : checkFoilByLighting,
    foilGlintCheck: isRemoveModeActive ? undefined : foilGlintCheck,
    autoCapture: handScanActive,
    skipDuplicateCheck: isRemoveModeActive,
    holdsHandScanRepeats: isHandScanRepeatTapEnabled,
    tracksHandScannedCards: isHandScanCardTrackingEnabled,
    dingsAfterEveryScan: isHandScanDingEnabled && handScanActive,
    pausesForSecondAttempt: isReady && !handScanActive && !scansIntoPile,
  });
  const torch = useCameraTorch(videoRef, isBrowserCameraActive);
  const ledControl = useSorterLedControl();
  const isCameraActive = piRemote ? piScan.cameraReady : isBrowserCameraActive;
  usePrefetchScanModels(
    !piRemote && (isBrowserCameraActive || phonePairingStatus === "connected"),
  );
  const piScanLive =
    piScan.state.phase === "running" || piScan.state.phase === "paused";
  const displayStatus: ScannerStatus = piScanLive
    ? piScan.state.phase === "running"
      ? "scanning"
      : "paused"
    : piRemote && piScan.cameraReady
      ? "paused"
      : status;
  const piScanLedsOn = piScan.state.ledsOn;
  const ledToggle: SorterLedToggle | null = piScan.cameraReady
    ? piScanLive && piScanLedsOn !== undefined
      ? { isOn: piScanLedsOn, toggle: () => piScan.setLedsOn(!piScanLedsOn) }
      : null
    : ledControl.toggle;
  const allowDuplicates = piScanLive
    ? (piScan.state.allowDuplicates ?? true)
    : browserAllowDuplicates;
  allowDuplicatesRef.current = allowDuplicates;
  const setAllowDuplicates = useCallback(
    (value: boolean) => {
      setBrowserAllowDuplicates(value);
      if (piScanLive)
        void updatePiScanSettings({ allowDuplicates: value }).then((result) => {
          if (result.data) applyPiScanState(result.data);
        });
    },
    [piScanLive, setBrowserAllowDuplicates],
  );
  setAllowDuplicatesRef.current = setAllowDuplicates;
  const isSideControls = controlsPosition === "side";

  const handleOpenPhonePairing = () => {
    setPhoneDialogOpen(true);
    if (phonePairingStatus === "idle" || phonePairingStatus === "error")
      startPhonePairing();
  };

  const handlePhoneDialogOpenChange = (open: boolean) => {
    setPhoneDialogOpen(open);
    if (!open && phonePairingStatus !== "connected") stopPhonePairing();
  };
  const scanningBlocked = isAtScanLimit;
  const selectStationCamera = useCallback((cameraId: string) => {
    if (piRemote && piScanLive) {
      toast.error(t("piHardware.stopBeforeSwitching"));
      return;
    }
    void selectCamera(cameraId);
  }, [piRemote, piScanLive, selectCamera, t, toast]);

  const verifyJam = useVerifyJam();
  const [ignoreIrSensors] = useIgnoreIrSensors();

  useSerialMessage((msg) => {
    if (
      typeof msg === "object" &&
      msg !== null &&
      "error" in msg &&
      (msg as Record<string, unknown>).error === "jam"
    ) {
      if (!SESSION_TIMER_RUNNING_STATUSES.includes(status)) return;
      if (ignoreIrSensors) return;

      const raw = msg as Record<string, unknown>;
      const module = Number(raw.module);

      void verifyJam(module).then((confirmed) => {
        if (!confirmed) return;
        pause();
        showJamToast({
          module,
          binNumber: raw.bin ? Number(raw.bin) : undefined,
        });
        void reportSerialEvent({
          command: "jam",
          sent: true,
          response: raw,
          collectionGuid: activeCollection?.guid,
          deviceGuid: device?.guid,
        });
      });
    }
  });

  const heldCardArrivalRef = useRef(false);

  const handleCardArrived = useCallback(() => {
    if (piRemote) return;
    if (document.hidden || isFeedHalted()) {
      heldCardArrivalRef.current = true;
      return;
    }
    if (status === "paused") handleResume();
    captureArrivedCard();
  }, [piRemote, status, handleResume, captureArrivedCard, isFeedHalted]);

  const handleResumeClick = useCallback(() => {
    handleResume();
    if (heldCardArrivalRef.current) {
      heldCardArrivalRef.current = false;
      captureCard();
    }
  }, [handleResume, captureCard]);

  useEffect(() => {
    setScannerRunning(SESSION_TIMER_RUNNING_STATUSES.includes(status));
  }, [status, setScannerRunning]);

  useEffect(() => () => setScannerRunning(false), [setScannerRunning]);

  useSupportPrompt(status);

  useEffect(() => {
    reportScannerError(status === "error" ? errorMessage : null);
  }, [status, errorMessage, reportScannerError]);
  useEffect(() => () => reportScannerError(null), [reportScannerError]);

  const wasActiveStationRef = useRef(isActive);
  useEffect(() => {
    const becameActive = isActive && !wasActiveStationRef.current;
    wasActiveStationRef.current = isActive;
    if (
      becameActive &&
      attention &&
      STATION_ATTENTION_FIXES[attention.kind] === "emptyBin" &&
      !binLimitReached &&
      !fullBins
    ) {
      reopenAttention();
    }
  }, [isActive, attention, binLimitReached, fullBins, reopenAttention]);

  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const onVisibilityChange = () => {
      if (piScan.cameraReady) return;
      if (!document.hidden) return;
      if (!PAUSE_WHEN_HIDDEN_STATUSES.includes(statusRef.current)) return;
      pause();
      const suggestsDesktopApp = !window.maultDesktop && !isMobile;
      toast.info(t("cardScanner.pausedTabHidden.title"), {
        id: PAUSED_TAB_HIDDEN_TOAST_ID,
        description: suggestsDesktopApp ? (
          <PausedTabHiddenToastBody />
        ) : (
          t("cardScanner.pausedTabHidden.description")
        ),
        duration: suggestsDesktopApp ? Infinity : undefined,
      });
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [toast, pause, piScan.cameraReady, t, isMobile]);

  useEffect(() => {
    if (status !== "paused") {
      toast.dismiss(PAUSED_TAB_HIDDEN_TOAST_ID);
      toast.dismiss(PAUSED_AFTER_UNMATCHED_SCANS_TOAST_ID);
    }
  }, [status, toast]);

  const deviceNeutralRef = useRef(false);

  useEffect(() => {
    if (status === "paused" || !isReady) deviceNeutralRef.current = false;
  }, [status, isReady]);

  const prepareDevice = useCallback(async () => {
    if (!isReady || deviceNeutralRef.current) return true;
    deviceNeutralRef.current = await resetToNeutral();
    return deviceNeutralRef.current;
  }, [isReady, resetToNeutral]);

  const handleFeedRef = useRef<() => Promise<void>>(async () => {});
  const handleFeed = useCallback(async () => {
    const retryFeedAction = {
      label: t("cardScanner.retryFeed"),
      onClick: () => void handleFeedRef.current(),
    };
    if (piRemote) return;
    if (!isReady) return;
    setIsFeeding(true);
    try {
      if (!(await prepareDevice())) return;
      const { sent, line: response } = await feedWithRetries(
        feedOneCard,
        (result) => (result.sent ? parseSerialReply(result.line) : null),
        ignoreIrSensors ? 0 : feederConfig.feedRetryCount,
        isFeedHalted,
      );
      if (!sent) {
        toast.error(t("cardScanner.feedFailed.title"), {
          description: t("feederCommandFailedDescription"),
          action: retryFeedAction,
        });
        void reportSerialEvent({
          command: "feeder",
          sent: false,
          response: null,
          collectionGuid: activeCollection?.guid,
          deviceGuid: device?.guid,
        });
        return;
      }
      if (!response) {
        toast.error(t("cardScanner.feedTimeout.title"), {
          description: t("feederTimeoutDescription"),
          action: retryFeedAction,
        });
        void reportSerialEvent({
          command: "feeder",
          sent: true,
          response: null,
          collectionGuid: activeCollection?.guid,
          deviceGuid: device?.guid,
        });
        return;
      }
      try {
        const parsed = JSON.parse(response) as Record<string, unknown>;
        if (parsed.empty && !ignoreIrSensors) {
          pauseForAttention({ kind: "hopperEmpty" });
          toast.error(t("feederEmpty.title"), {
            description: t("feederEmpty.description"),
            duration: Infinity,
            dismissible: true,
          });
          void reportSerialEvent({
            command: "feeder",
            sent: true,
            response: parsed,
            collectionGuid: activeCollection?.guid,
            deviceGuid: device?.guid,
          });
        } else if (parsed.error) {
          toast.error(t("feederError.title"), {
            description: parsed.moduleOneLoaded
              ? t("feederErrorReasons.moduleOneLoaded")
              : parsed.error === "busy"
                ? t("feederErrorReasons.busy")
                : t("feederErrorReasons.other", { error: String(parsed.error) }),
            duration: Infinity,
            dismissible: true,
            action: retryFeedAction,
          });
          void reportSerialEvent({
            command: "feeder",
            sent: true,
            response: parsed,
            collectionGuid: activeCollection?.guid,
            deviceGuid: device?.guid,
          });
        } else if (parsed.detected === false && !ignoreIrSensors) {
          if (isFeedHalted()) return;
          pauseForAttention({ kind: "noCardDetected" });
          toast.error(t("cardScanner.noCardDetected.title"), {
            description: t("cardScanner.noCardDetected.description"),
          });
          void reportSerialEvent({
            command: "feeder",
            sent: true,
            response: parsed,
            collectionGuid: activeCollection?.guid,
            deviceGuid: device?.guid,
          });
        } else {
          handleCardArrived();
        }
      } catch {
        toast.error(t("cardScanner.feedError.title"), {
          description: t("feederUnexpectedResponseDescription"),
        });
        void reportSerialEvent({
          command: "feeder",
          sent: true,
          response,
          collectionGuid: activeCollection?.guid,
          deviceGuid: device?.guid,
        });
      }
    } finally {
      setIsFeeding(false);
    }
  }, [
    toast,
    isReady,
    piRemote,
    ignoreIrSensors,
    feederConfig.feedRetryCount,
    prepareDevice,
    feedOneCard,
    isFeedHalted,
    handleCardArrived,
    pauseForAttention,
    t,
    activeCollection?.guid,
    device?.guid,
  ]);
  handleFeedRef.current = handleFeed;

  const handleClearDevice = useCallback(async () => {
    if (!isReady) return;
    setIsClearingDevice(true);
    try {
      const { sent, line: response } = await sendRequest(
        { clearDevice: true },
        10000,
      );
      if (!sent) {
        toast.error(t("cardScanner.clearFailed.title"), {
          description: t("cardScanner.clearFailed.description"),
        });
        return;
      }
      if (!response) {
        toast.error(t("cardScanner.clearTimeout.title"), {
          description: t("cardScanner.clearTimeout.description"),
        });
        return;
      }
      toast.success(t("cardScanner.deviceCleared.title"), {
        description: t("cardScanner.deviceCleared.description"),
      });
    } finally {
      setIsClearingDevice(false);
    }
  }, [toast, isReady, sendRequest, t]);

  const isModuleOneEmpty = useCallback(async () => {
    if (!isReady || ignoreIrSensors) return false;
    try {
      const { line: response } = await sendRequest({ readIR: true }, 2000);
      const parsed = parseSerialReply(response);
      return Array.isArray(parsed?.ir) && !parsed.ir[0];
    } catch {
      return false;
    }
  }, [isReady, ignoreIrSensors, sendRequest]);

  const handleForceScanClick = useCallback(async () => {
    if (piRemote) return;
    if (await isModuleOneEmpty()) {
      toast.error(t("cardScanner.noCardDetected.title"), {
        description: t("cardScanner.noCardDetected.description"),
      });
      return;
    }
    handleForceScan();
  }, [piRemote, toast, isModuleOneEmpty, handleForceScan, t]);

  useEffect(() => {
    return registerCardArrivedHook(handleCardArrived);
  }, [registerCardArrivedHook, handleCardArrived]);

  const isFlatbedMode =
    cameraSource === "document-scanner" &&
    documentScannerMode === "flatbed" &&
    isCameraActive;

  const flatbedScan = useFlatbedScan({
    isEnabled: isFlatbedMode,
    hasSorter: isConnected,
    ignoreIrSensors,
    scannerStatus: status,
    readIR,
    scanFlatbedCard,
    discardDocumentScannerPage: () => {
      releaseDocumentScannerPages(takeDocumentScannerPages());
    },
    onCardReady: handleCardArrived,
    onScanFailed: (reason) =>
      toast.error(t("flatbed.scanFailed"), {
        description: documentScanErrorMessage(tCards, reason),
      }),
    onModuleOneNotEmpty: () =>
      toast.error(t("documentScannerFeed.moduleOneNotEmpty")),
  });

  const isDocumentScannerSpeedupsEnabled = useFeatureFlag(DOCUMENT_SCANNER_SPEEDUPS_FLAG);
  const isDocumentScannerEarlyFeedEnabled = useFeatureFlag(DOCUMENT_SCANNER_EARLY_FEED_FLAG);
  const feedDocumentScannerCardWithTiming = useCallback(async () => {
    const feedTiming = beginDocumentScannerFeedTiming();
    const result = await feedDocumentScannerCard();
    feedTiming?.finish(result);
    return result;
  }, [beginDocumentScannerFeedTiming, feedDocumentScannerCard]);

  const isFeederMode =
    cameraSource === "document-scanner" &&
    documentScannerMode === "feeder" &&
    isCameraActive;
  const isStandaloneFeederMode = isFeederMode && !isConnected;

  useEffect(() => {
    if (!promptsFeederSetup || !isFeederMode || isFeederCardSetupSaved || !selectedCameraId) return;
    if (feederCardSetupPromptedRef.current === selectedCameraId) return;
    feederCardSetupPromptedRef.current = selectedCameraId;
    setFeederCardSetupOpen(true);
  }, [promptsFeederSetup, isFeederMode, isFeederCardSetupSaved, selectedCameraId]);

  const standaloneFeeder = useStandaloneDocumentFeeder({
    isEnabled: isStandaloneFeederMode,
    isAutoFeedEnabled: autoFeed,
    scannerStatus: status,
    feedDocumentScannerCard: feedDocumentScannerCardWithTiming,
    prefetchDocumentScannerCard: isDocumentScannerSpeedupsEnabled
      ? prefetchDocumentScannerCard
      : undefined,
    discardPrefetchedDocumentScannerCard,
    discardDocumentScannerPage: () => {
      releaseDocumentScannerPages(takeDocumentScannerPages());
    },
    onCardReady: handleCardArrived,
    onHopperEmpty: () => {
      pause();
      toast.info(t("feederEmpty.title"), {
        id: "document-scanner-hopper-empty",
        description: t("feederEmpty.description"),
      });
    },
    onFeedFailed: (reason) => {
      pause();
      toast.error(t("documentScannerFeed.scanFailed"), {
        description: documentScanErrorMessage(tCards, reason),
      });
    },
  });

  useEffect(() => {
    if (isFlatbedMode && autoFeed) setAutoFeed(false);
  }, [isFlatbedMode, autoFeed, setAutoFeed]);

  useEffect(() => {
    if (!isFlatbedMode || flatbedPlacement || !selectedCameraId) return;
    if (flatbedPlacementPromptedRef.current === selectedCameraId) return;
    flatbedPlacementPromptedRef.current = selectedCameraId;
    setFlatbedPlacementOpen(true);
  }, [isFlatbedMode, flatbedPlacement, selectedCameraId]);

  useEffect(() => {
    if (cameraSource !== "document-scanner" || documentScannerMode !== "feeder")
      return;
    const identifiesBeforeCardLands =
      isDocumentScannerSpeedupsEnabled && !ignoreIrSensors && !isSimulatedDocumentScanner;
    return registerFeedSource(
      (feedOptions) =>
        feedCardFromDocumentScanner({
          feedDocumentScannerCard: feedDocumentScannerCardWithTiming,
          readIR,
          ignoreIrSensors,
          moduleOneIsClear: feedOptions?.moduleOneIsClear,
          identifiesBeforeCardLands,
          onCardArrivalPending: setPendingCardArrival,
          onCardLanding: measureDocumentScannerCardLanding,
        describeScannerError: (reason) =>
          documentScanErrorMessage(tCards, reason),
        deliverCardWithSorterFeeder: isSimulatedDocumentScanner
          ? () => sendRequest({ feeder: true }, FEEDER_RESPONSE_TIMEOUT_MS)
          : undefined,
        onFlatbedPageScanned: () =>
          toast.info(t("documentScannerFeed.moveFlatbedCard.title"), {
            id: "document-scanner-move-flatbed-card",
            description: t("documentScannerFeed.moveFlatbedCard.description"),
          }),
        cardDidNotArriveMessage: t("documentScannerFeed.cardDidNotArrive"),
        moduleOneNotEmptyMessage: t("documentScannerFeed.moduleOneNotEmpty"),
      }),
      { feedsEarlyWhenModuleOneClears: isDocumentScannerEarlyFeedEnabled && !ignoreIrSensors },
    );
  }, [
    cameraSource,
    documentScannerMode,
    registerFeedSource,
    setPendingCardArrival,
    measureDocumentScannerCardLanding,
    feedDocumentScannerCardWithTiming,
    isDocumentScannerSpeedupsEnabled,
    isDocumentScannerEarlyFeedEnabled,
    isSimulatedDocumentScanner,
    sendRequest,
    readIR,
    ignoreIrSensors,
    toast,
    t,
    tCards,
  ]);

  useEffect(() => {
    return registerPauseHook(handlePause);
  }, [registerPauseHook, handlePause]);

  const handleResumeScanning = useCallback(async () => {
    if (piScan.cameraReady) {
      startPiScan();
      return;
    }
    if (piRemote || !(await prepareDevice())) return;
    clearFeedHalt();
    if (heldCardArrivalRef.current && (await isModuleOneEmpty())) {
      heldCardArrivalRef.current = false;
    }
    if (heldCardArrivalRef.current) {
      handleResumeClick();
      return;
    }
    handleResume();
    if (!autoFeed) return;
    await ledControl.lightBeforeFirstFeed();
    if (isFeedHalted()) return;
    void handleFeed();
  }, [
    piRemote,
    piScan.cameraReady,
    startPiScan,
    prepareDevice,
    clearFeedHalt,
    isModuleOneEmpty,
    handleResumeClick,
    handleResume,
    handleFeed,
    autoFeed,
    ledControl,
    isFeedHalted,
  ]);

  useDesktopScannerControls({
    status,
    enabled: isActive && !piRemote && !piScan.cameraReady,
    isConnected,
    isReady,
    autoFeed,
    isClearingDevice,
    onPause: pause,
    onResume: () => void handleResumeScanning(),
    onToggleAutoFeed: () => setAutoFeed(!autoFeed),
    onClearDevice: () => void handleClearDevice(),
    flatbedScan: isFlatbedMode ? flatbedScan : undefined,
  });

  useEffect(() => {
    return registerResumeHook(handleResumeScanning);
  }, [registerResumeHook, handleResumeScanning]);

  const handleContinueAfterBinLimit = useCallback(
    async (options: EmptyBinOptions) => {
      if (await resolveBinLimit(options)) handleResumeScanning();
    },
    [resolveBinLimit, handleResumeScanning],
  );

  const handleEmptyNextFullBin = useCallback(
    async (options: EmptyBinOptions) => {
      if (await emptyNextFullBin(options)) handleResumeScanning();
    },
    [emptyNextFullBin, handleResumeScanning],
  );

  const handleEmptyAllPackBins = useCallback(async () => {
    if (await emptyAllFullBins()) handleResumeScanning();
  }, [emptyAllFullBins, handleResumeScanning]);

  const canScan = isCameraActive;
  const wasReadyRef = useRef(canScan);
  const pausedByCameraLossRef = useRef(false);
  useEffect(() => {
    if (piScan.cameraReady) {
      wasReadyRef.current = canScan;
      return;
    }
    if (!canScan && wasReadyRef.current) {
      pausedByCameraLossRef.current = status !== "paused";
      handlePause();
    }
    if (canScan && !wasReadyRef.current) {
      if (status === "paused" && pausedByCameraLossRef.current) handleResume();
      pausedByCameraLossRef.current = false;
    }
    wasReadyRef.current = canScan;
  }, [canScan, handlePause, handleResume, piScan.cameraReady, status]);

  const handleResetAfterEmergencyStop = async () => {
    setIsResettingSorter(true);
    try {
      await resetAfterEmergencyStop();
    } finally {
      setIsResettingSorter(false);
    }
  };
  const piScanEmergencyStopped = piScan.state.emergencyStopped === true;

  const scannerControls = (
    <ScannerControls
      flatbedScan={isFlatbedMode ? flatbedScan : undefined}
      onCalibrateFlatbed={() => setFlatbedPlacementOpen(true)}
      onSetUpFeederCard={
        isFeederMode ? () => setFeederCardSetupOpen(true) : undefined
      }
      orientation={isSideControls ? "vertical" : "horizontal"}
      duplicatesSetting={
        isConnected
          ? undefined
          : { isAllowed: allowDuplicates, onChange: setAllowDuplicates }
      }
      status={displayStatus}
      isConnected={isConnected}
      isReady={isReady}
      isFeeding={
        isFeeding ||
        standaloneFeeder.isFeeding ||
        piScan.starting ||
        (piScan.state.phase === "running" && !piWaitingForFeed)
      }
      isClearingDevice={isClearingDevice}
      onForceScan={handleForceScanClick}
      onAddAgain={piRemote ? undefined : handleForceAddDuplicate}
      onPause={piScan.cameraReady ? () => void piScan.pause() : pause}
      onResume={handleResumeScanning}
      onFeed={
        piScan.cameraReady
          ? () => {
              if (
                piScan.state.phase === "running" ||
                piScan.state.phase === "paused"
              ) {
                piScan.feed();
                return;
              }
              void piScan.startOrResume();
            }
          : isStandaloneFeederMode
            ? standaloneFeeder.feedOneCard
            : handleFeed
      }
      standaloneFeeder={isStandaloneFeederMode}
      canFeedStandalone={standaloneFeeder.canFeedOneCard}
      onClearDevice={handleClearDevice}
      sessionFeed={piScan.cameraReady}
      sessionLive={piScanLive}
      onStop={() => void piScan.stop()}
      onEmergencyStop={
        piScan.cameraReady
          ? () => void piScan.emergencyStop()
          : () => void emergencyStop()
      }
      emergencyStopped={
        piScan.cameraReady ? piScanEmergencyStopped : isEmergencyStopped
      }
      onResetAfterEmergencyStop={
        piScan.cameraReady
          ? undefined
          : () => void handleResetAfterEmergencyStop()
      }
      isResettingSorter={isResettingSorter}
      onAutoFeedChange={changeAutoFeed}
      ledToggle={ledToggle}
    />
  );

  const dialogs = (
    <>
      <PhoneCameraPairingDialog
        open={phoneDialogOpen}
        onOpenChange={handlePhoneDialogOpenChange}
        status={phonePairingStatus}
        pairingUrl={phonePairingUrl}
        onRetry={startPhonePairing}
        onDisconnect={() => {
          stopPhonePairing();
          setPhoneDialogOpen(false);
        }}
      />
      <EmptyBinToLocationDialog
        binNumber={binLimitReached?.binNumber ?? null}
        title={t("binLimitDialog.title", {
          number: binLimitReached?.binNumber,
        })}
        description={t("binLimitDialog.description", {
          number: binLimitReached?.binNumber,
          limit: binLimitCapacity,
        })}
        dismissLabel={t("binLimitDialog.notNow")}
        preferLocation={!!selectedSet?.isChaosMode}
        asksForLocation={storesEmptiedBinCards(selectedSet)}
        collectionGuid={activeCollection?.guid}
        onOpenChange={(open) => {
          if (!open) dismissBinLimit();
        }}
        onConfirm={handleContinueAfterBinLimit}
      />
      <RepackCompleteDialog
        binNumbers={selectedSet?.isRepackMode ? fullBins : null}
        onEmptyAll={handleEmptyAllPackBins}
        onClose={dismissFullBins}
      />
      <EmptyBinToLocationDialog
        binNumber={selectedSet?.isRepackMode ? null : (fullBins?.[0] ?? null)}
        step={
          fullBins
            ? {
                index: fullBinCount - fullBins.length + 1,
                total: fullBinCount,
              }
            : undefined
        }
        asksForLocation={storesEmptiedBinCards(selectedSet)}
        collectionGuid={activeCollection?.guid}
        onOpenChange={(open) => {
          if (!open) dismissFullBins();
        }}
        onConfirm={handleEmptyNextFullBin}
      />
      <FlatbedPlacementDialog
        open={flatbedPlacementOpen}
        onOpenChange={setFlatbedPlacementOpen}
      />
      <FeederCardSetupDialog
        open={feederCardSetupOpen}
        onOpenChange={setFeederCardSetupOpen}
      />
      <StaleDeviceDialog
        open={staleDialogOpen}
        onOpenChange={(open) => {
          if (!open) onDismissStaleDialog();
        }}
        onRunTest={onRunTest}
        onCalibrateFirst={onCalibrateFirst}
      />
    </>
  );

  const piSecondAttemptHold = piScanLive ? piScan.state.secondAttemptHold : null;
  const secondAttemptHold: ScanSecondAttemptHoldControls | null = piSecondAttemptHold
    ? {
        ...piSecondAttemptHold,
        onTryAgain: () => void piScan.resume({ secondAttempt: "tryAgain" }),
        onSortAnyway: () => void piScan.resume({ secondAttempt: "sortAnyway" }),
      }
    : browserSecondAttemptHold
      ? {
          ...browserSecondAttemptHold,
          onTryAgain: () => resolveSecondAttempt("tryAgain"),
          onSortAnyway: () => resolveSecondAttempt("sortAnyway"),
        }
      : null;

  if (renderChrome) {
    return (
      <div
        className={cn("relative isolate overflow-hidden bg-black", className)}
      >
        <video ref={videoRef} className="hidden" playsInline muted />
        {piRemote && isCameraActive && (
          <PiCameraPreview
            linkedHostGuid={linkedPiGuid}
            cameraId={selectedCameraId}
            alt={t("piScan.preview")}
            rotated
            flipped={device?.flipCamera}
            className="absolute max-w-none"
          />
        )}
        <canvas
          ref={displayCanvasRef}
          aria-label={t("a11y.cameraPreview")}
          className={cn("absolute", piRemote && "hidden")}
        />
        <canvas
          ref={overlayCanvasRef}
          aria-hidden
          className={cn(
            "absolute z-20 pointer-events-none",
            piRemote && "hidden",
          )}
        />
        <CameraConnectingOverlay />
        {renderChrome({
          status: displayStatus,
          secondAttemptHold,
          heldRepeatCard:
            isHandScanRepeatTapEnabled && handScanActive && !piRemote && displayStatus === "duplicate" && duplicateCard
              ? { cardName: duplicateCard.name, onAdd: handleForceAddDuplicate }
              : null,
          errorMessage,
          isCameraActive,
          isConnected: isConnected || piScanLive,
          isReady: isReady || piScan.cameraReady,
          sensorBlockedModule,
          firmwareVersion,
          hasCatchAll,
          autoFeed,
          allowDuplicates,
          isAtScanLimit,
          cameras,
          selectedCameraId,
          onPause: piScan.cameraReady ? () => void piScan.pause() : pause,
          onResume: () => void handleResumeScanning(),
          onScanOnce: () => void handleForceScanClick(),
          onRetry: handleRetryError,
          onResolveSensorBlocked: reopenSensorBlockedToast,
          onSelectCamera: selectStationCamera,
          onAutoFeedChange: changeAutoFeed,
          onAllowDuplicatesChange: setAllowDuplicates,
          isFeeding:
            isFeeding ||
            piScan.starting ||
            (piScan.state.phase === "running" && !piWaitingForFeed),
          isClearingDevice,
          isResettingDevice,
          onFeed: piScan.cameraReady
            ? () => {
                if (piScanLive) {
                  piScan.feed();
                  return;
                }
                startPiScan();
              }
            : () => void handleFeed(),
          onClearDevice: () => void handleClearDevice(),
          onResetDevice: () => void handleResetToNeutral(),
          isEmergencyStopped: piScan.cameraReady
            ? piScanEmergencyStopped
            : isEmergencyStopped,
          isResettingSorter,
          onEmergencyStop: piScan.cameraReady
            ? () => void piScan.emergencyStop()
            : () => void emergencyStop(),
          onResetAfterEmergencyStop: () =>
            void handleResetAfterEmergencyStop(),
          onStopSession: piScanLive ? () => void piScan.stop() : null,
          scansIntoPile,
          handScan,
          handScanActive,
          tracksHandScannedCards: isHandScanCardTrackingEnabled && handScanActive,
          lastRoutedBin: visibleLastRoutedBin,
          onHandScanChange: setHandScan,
          handScanBins,
          onHandScanBinsChange: setHandScanBins,
          torch,
          leds: ledToggle,
        })}
        {dialogs}
      </div>
    );
  }

  const showStatusStrip = !isSideControls;
  const attentionFix = attention ? STATION_ATTENTION_FIXES[attention.kind] : null;
  const overlayProps: ScannerOverlayProps = {
    status: displayStatus,
    secondAttemptHold,
    pauseReason: attention ? attentionLabel(attention) : undefined,
    pauseFix:
      attention?.kind === "jam"
        ? { label: t("scannerOverlay.showJamOptions"), onClick: reopenAttention }
        : attentionFix === "emptyBin"
          ? { label: t("stations.attention.fixes.emptyBin"), onClick: reopenAttention }
          : undefined,
    errorMessage,
    isCameraActive,
    isConnected,
    isReady,
    sensorBlockedModule,
    onResolveSensorBlocked: reopenSensorBlockedToast,
    firmwareVersion,
    hasCatchAll,
    autoFeed: autoFeed || isStandaloneFeederMode,
    cameraSource,
    phonePairingStatus,
    hasStillPhoto,
    dailyLimitReached: isAtScanLimit,
    onRetryError: handleRetryError,
    cameraMenu: {
      hostControlled: piRemote,
      isCameraActive,
      cameras,
      documentScannerOptions,
      isFlatbedSelected: isFlatbedMode,
      selectedCameraId,
      phonePairingStatus,
      scanningBlocked,
      onCameraConnect: handleRetryError,
      onCameraDisconnect: handleStopCamera,
      onCameraSelect: selectStationCamera,
      onCalibrateFlatbed: () => setFlatbedPlacementOpen(true),
      isFeederSelected: isFeederMode,
      onSetUpFeederCard: () => setFeederCardSetupOpen(true),
      onOpenPhonePairing: handleOpenPhonePairing,
    },
    onOpenPhonePairing: handleOpenPhonePairing,
    onConnectScanner: connect,
    onConnectScannerBluetooth: connectBluetooth,
    onConnectScannerCloud: connectCloud,
    bluetoothSupported,
    handScanActive:
      handScanActive ||
      (isFlatbedMode && !isConnected) ||
      isStandaloneFeederMode,
    tracksHandScannedCards:
      isHandScanCardTrackingEnabled &&
      handScanActive &&
      cameraSource === "local",
    flatbedScan: isFlatbedMode ? flatbedScan : undefined,
    lastRoutedBin: visibleLastRoutedBin,
    onEnableHandScan: () => setHandScan(true),
    sessionLive: piScanLive || piScan.starting,
    piReady: piScan.cameraReady,
    sessionDetail:
      piScan.starting && !piScanLive
        ? t("piScan.starting")
        : piScanStatusText(t, piScan.state),
  };

  return (
    <div
      className={cn(
        "flex overflow-hidden gap-2",
        isSideControls ? "flex-row" : "flex-col-reverse md:flex-col",
        className,
      )}
    >
      <div
        className={showStatusStrip ? "flex flex-col gap-1.5" : "contents"}
      >
        <div
          className={cn(
            "relative isolate overflow-hidden rounded-card bg-card",
            isSideControls
              ? "h-full aspect-[2.5/3.5] shrink-0"
              : "w-full h-full max-w-full",
            !compact && !isSideControls && "md:aspect-[2.5/3.5]",
            piRemote && !isSideControls && "max-md:aspect-[2.5/3.5] max-md:h-auto max-md:shrink-0",
            isRemoveModeActive && "ring-2 ring-destructive ring-inset",
          )}
        >
          <video ref={videoRef} className="hidden" playsInline muted />
          {piRemote && isCameraActive && (
            <PiCameraPreview
              linkedHostGuid={linkedPiGuid}
              cameraId={selectedCameraId}
              alt={t("piScan.preview")}
              rotated
              flipped={device?.flipCamera}
              className="absolute max-w-none"
            />
          )}
          <canvas
            ref={displayCanvasRef}
            aria-label={t("a11y.cameraPreview")}
            className={cn(
              "absolute",
              piRemote && "hidden",
              previewRotated && cameraSource === "local" && "rotate-90",
            )}
          />
          <canvas
            ref={overlayCanvasRef}
            aria-hidden
            className={cn(
              "absolute z-20 pointer-events-none",
              piRemote && "hidden",
              previewRotated && cameraSource === "local" && "rotate-90",
            )}
          />
          <CameraConnectingOverlay />
          {isAdmin && debugImageUrl && (
            <Tooltip>
              <TooltipTrigger
                aria-label={t("a11y.showLastSearchImage")}
                className="absolute bottom-2 left-2 z-30 flex items-center justify-center size-7 rounded-lg bg-background/70 text-foreground backdrop-blur-sm hover:bg-background/90 transition-colors"
              >
                <IconEye className="size-4" />
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="max-w-none overflow-hidden rounded-xl bg-popover p-0 text-popover-foreground shadow-popover ring-1 ring-border"
              >
                <ScanPhoto
                  src={debugImageUrl}
                  alt={t("cardScanner.lastSearchImageAlt")}
                  loading="eager"
                  className="w-48"
                />
              </TooltipContent>
            </Tooltip>
          )}
          <ScannerOverlay
            {...overlayProps}
            region={showStatusStrip ? "viewer" : "all"}
          />
          <ScannerStatusBar
            isCameraActive={isCameraActive}
            isConnected={isConnected}
            autoFeed={autoFeed}
            allowDuplicates={allowDuplicates}
            cameras={cameras}
            documentScannerOptions={documentScannerOptions}
            isFlatbedSelected={isFlatbedMode}
            onCalibrateFlatbed={() => setFlatbedPlacementOpen(true)}
            isFeederSelected={isFeederMode}
            onSetUpFeederCard={() => setFeederCardSetupOpen(true)}
            selectedCameraId={selectedCameraId}
            phonePairingStatus={phonePairingStatus}
            scanningBlocked={scanningBlocked}
            onCameraConnect={handleRetryError}
            onCameraDisconnect={handleStopCamera}
            onCameraSelect={selectStationCamera}
            onOpenPhonePairing={handleOpenPhonePairing}
            onScannerConnect={connect}
            onScannerConnectBluetooth={connectBluetooth}
            onScannerConnectCloud={connectCloud}
            bluetoothSupported={bluetoothSupported}
            onScannerDisconnect={disconnect}
            onScannerRetry={sendTest}
            onCalibrate={() => {
              setActiveStation(station.id);
              navigate("/app/calibrate");
            }}
            onConnectAnotherUsb={() => connectAnotherSorter("usb")}
            onConnectAnotherBluetooth={() => connectAnotherSorter("bluetooth")}
            onConnectAnotherCloud={connectAnotherSorterCloud}
            canConnectAnotherSorter={canConnectAnotherSorter}
            sorterLimitReason={sorterLimitReason}
            onUpgrade={() => navigate(SETTINGS_PATHS.billing)}
            isReady={isReady}
            isClearingDevice={isClearingDevice}
            isResettingDevice={isResettingDevice}
            onClearDevice={() => void handleClearDevice()}
            onResetDevice={() => void handleResetToNeutral()}
            onAutoFeedChange={changeAutoFeed}
            onAllowDuplicatesChange={setAllowDuplicates}
            handScan={handScan}
            onHandScanChange={setHandScan}
            handScanBins={handScanBins}
            onHandScanBinsChange={setHandScanBins}
          />
        </div>
        {showStatusStrip && (
          <ScannerOverlay
            {...overlayProps}
            region="status-strip"
          />
        )}
      </div>
      {isCameraActive && !controlsContainer && scannerControls}
      {isCameraActive &&
        controlsContainer &&
        createPortal(scannerControls, controlsContainer)}
      {dialogs}
    </div>
  );
}
