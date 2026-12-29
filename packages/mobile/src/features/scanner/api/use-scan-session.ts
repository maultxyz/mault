import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyAutoAssignTarget,
  CARD_SEARCH_ALL_LANGUAGES,
  scanPileCardOf,
  prepareMatchedScanPlan,
  prepareUnmatchedScanPlan,
  scanCompletionPauseReason,
  applyPickListFound,
  claimedLocationBesideOtherBins,
  scanBinCapacity,
  binFillPercent,
  type BinFillLevel,
  computeBinCount,
  consecutiveUnmatchedScansAfter,
  pausesForConsecutiveUnmatchedScans,
  DEFAULT_CAPTURE_SETTLE_DELAY_MS,
  DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
  DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS,
  captureStillCardFrame,
  earlyRouteBinOf,
  type MatchedScanPlanInput,
  DEFAULT_FEEDER_CALIBRATION,
  feedNextCardAfterRoutedCard,
  feedWithRetries,
  binStorageBatchStarts,
  claimStorageBatchStart,
  findScannerControlCommandProblem,
  resolveControlCardBinNumber,
  runScanWorkflow,
  runScanDisposition,
  scanSecondAttemptSettings,
  detectsYugiohEditions,
  parsePublicShareLinkUrl,
  parseShareLinkUrl,
  parseShortLinkUrl,
  parseStorageLabelUrl,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  DEFAULT_SCAN_REGION,
  getCatchAllBin,
  getChaosBins,
  getRepackPackBins,
  tracksBinCopies,
  getOrderSortProgress,
  isOrderSortMode,
  tracksScanBinContents,
  CollectionCopyCounter,
  usesCollectionCopyRules,
  classifyFeedReply,
  classifyRouteReply,
  isFedEvent,
  isFeedTimeoutReply,
  isFirmwareFeatureSupported,
  OCR_REGIONS_BY_GAME_KEY,
  routeForBin,
  SERIAL_JAM_ERROR,
  type SerialReply,
  toRuleCard,
  withScanRuleFields,
  presetMatchGameKeys,
  presetMatchedGameOptions,
  type AutoAssignTarget,
  type BinConfig,
  type BinContentCard,
  type BinRoute,
  type BinWindow,
  type ScanCompletionPauseReason,
  type ScanSecondAttemptChoice,
  type ScanSecondAttemptReason,
  type ScanPickListUpdate,
  type ScannerControlCommand,
  type ScanRoutingContext,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
  DEFAULT_ORG_PRICING,
  scanGiftRevealOf,
  scanPanelAlternatives,
  toConditionMultipliers,
  storesEmptiedBinCards,
  measureScanTiming,
  ScanIdentifyRequestError,
  type ScanTiming,
  cardFingerprint,
  createHandScanCardTracker,
  createSharpnessBaseline,
} from "@magic-vault/shared";
import {
  createPhoneScanTiming,
  scanTimingSettingsQueryOptions,
} from "@/features/scanner/api/scan-timings";
import { liveImageToCapturedFrame } from "@/features/scanner/lib/frame";
import {
  binHeightsQueryOptions,
  feederConfigQueryOptions,
} from "@/features/calibration/api/calibration-configs";
import { releaseScanLock } from "@/features/collections/api/collections";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import {
  binRoutesQueryOptions,
  binSetsQueryOptions,
} from "@/features/devices/api/devices";
import { billingQueryOptions } from "@/features/org/api/billing";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { showScanGiftReveal } from "@/features/scanner/lib/scan-gift-reveal-store";
import {
  binWindowsOf,
  fetchBinContents,
  fetchCollectionCopyCounts,
  fetchBinCounts,
} from "@/features/scanner/api/bin-counts";
import {
  activateBinSet,
  emptyBins,
  markPickListFound,
  saveBinConfig,
} from "@/features/rules/api/bin-sets";
import {
  useCollectionCopyCountsEnabled,
  useWithCollectionCopyRuleFields,
} from "@/features/rules/api/use-collection-copy-rule-fields";
import { useWithCardLanguageRuleField } from "@/features/rules/api/use-card-language-rule-field";
import { sendSortOnlyScan } from "@/features/scanner/api/scan-saves";
import { gamesQueryOptions } from "@/features/games/api/games";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";
import { usePersistedScanSettings } from "@/features/scanner/api/use-persisted-scan-settings";
import { useScanDestination } from "@/features/scanner/api/use-scan-destination";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { configsFromSet } from "@/features/scanner/lib/bin-routing";
import { createHandScanTracker, handScanTargetKey } from "@/features/scanner/lib/hand-scan";
import { identifyCard } from "@/features/scanner/lib/identify";
import { readScannerQrText } from "@/features/scanner/lib/scanner-control-code";
import { detectCornersWithPixels, warmScanModels } from "@/features/scanner/lib/inference";
import { reportSerialEvent } from "@/features/sorter/api/serial-events";
import { useSorter, useSorterMessage } from "@/features/sorter/api/use-sorter";
import { useDeployNotice } from "@/features/stream/api/use-app-stream";
import { useSoundRulePlayer } from "@/features/sounds/api/use-sound-rule-player";
import { playScanDoneDing } from "@/features/sounds/lib/sound-playback";
import { useLedRulePlayer } from "@/features/led-rules/api/use-led-rule-player";
import type { LedRulePlayer } from "@/lib/interfaces/led-rules";
import { ledRuleEventForPause } from "@/features/led-rules/lib/led-rules-draft";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BIN_DATA_RETRY_MS,
  CONTROL_CARD_NOTICE_DURATION_MS,
  SECOND_ATTEMPT_PAUSE_REASONS,
  SCAN_MODEL_DOWNLOAD_PROGRESS_STEP_PERCENT,
  SESSION_FEED_IMAGE_LIMIT,
  SESSION_FEED_LIMIT,
  HAND_SCAN_QUEUEING_PHASES,
  MOBILE_HAND_SCAN_MAX_QUEUED_CARDS,
} from "@/lib/constants/scanner";
import { HAND_SCAN_BINS_KEY, HAND_SCAN_KEY } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";
import { shortLinkBaseUrls } from "@/lib/short-link-base-urls";
import type {
  CapturedFrame,
  CardSaveResult,
  ControlCardNotice,
  EarlyRoutedScan,
  FeedCommand,
  HeldHandScanRepeat,
  IdentifyOutcome,
  Orientation,
  LiveCorners,
  LiveDetectedFrame,
  QueuedHandScanCard,
  LiveDetectionCadence,
  RoutedCardTarget,
  ScanFeedEntry,
  ScanFeedEntryPatch,
  ScannerPauseReason,
  ScannerPhase,
  ScanSessionInputs,
  ScanSessionValue,
  SorterCommandPhase,
  SorterEventDetails,
} from "@/lib/interfaces/scanner";
import { delay } from "@/lib/delay";
import { useSorterLedSync } from "@/features/sorter/api/use-sorter-led-sync";
import { useOpenStorageLabel } from "@/features/storage/api/use-open-storage-label";

export function useScanSession({
  capture,
  grabLiveFrame,
}: ScanSessionInputs): ScanSessionValue {
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const openStorageLabel = useOpenStorageLabel();
  const sorter = useSorter();
  const { saveCard, saveUnmatched } = usePendingSaves();
  const { collection, collections, setScanTargetGuid } = useScanTarget();
  const { data: binSets } = useQuery(binSetsQueryOptions(orgId));
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { data: binRoutes } = useQuery(
    binRoutesQueryOptions(sorter.device?.guid ?? null),
  );
  const { data: feederConfig } = useQuery(
    feederConfigQueryOptions(sorter.device?.guid ?? null),
  );
  const { data: binHeights, isError: binHeightsRequestFailed } = useQuery(
    binHeightsQueryOptions(sorter.device?.guid ?? null),
  );
  const { data: isScanTimingEnabled = false } = useQuery(scanTimingSettingsQueryOptions(orgId));
  const scanTimingRef = useRef<ScanTiming | null>(null);
  const stillLiveFrameRef = useRef<LiveDetectedFrame | null>(null);
  const queuedHandScanCardsRef = useRef<QueuedHandScanCard[]>([]);
  const expectsDifferentHandScanCardRef = useRef(false);
  const lastHandScanCardIdRef = useRef<string | null>(null);
  useEffect(
    () => () => {
      stillLiveFrameRef.current?.image.dispose();
      stillLiveFrameRef.current = null;
      for (const { liveFrame } of queuedHandScanCardsRef.current) liveFrame.image.dispose();
      queuedHandScanCardsRef.current = [];
    },
    [],
  );
  const [scanTimingSessionId] = useState(() => Crypto.randomUUID());
  const binHeightsFailed = binHeightsRequestFailed && !binHeights;

  const [phase, setPhaseState] = useState<ScannerPhase>("idle");
  const [pauseReason, setPauseReason] = useState<ScannerPauseReason | null>(
    null,
  );
  const [pauseDetail, setPauseDetail] = useState<string | null>(null);
  const [pauseBinNumbers, setPauseBinNumbers] = useState<number[]>([]);
  const [feed, setFeed] = useState<ScanFeedEntry[]>([]);
  const [holdStillProgress, setHoldStillProgress] = useState(0);
  const [heldHandScanRepeat, setHeldHandScanRepeat] = useState<HeldHandScanRepeat | null>(null);
  const heldHandScanRepeatRef = useRef<IdentifyOutcome | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [modelError, setModelError] = useState<string | null>(null);
  const [modelDownloadPercent, setModelDownloadPercent] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const leds = useSorterLedSync(isRunning);
  const firstFeedRequestRef = useRef(0);
  const [autoFeed, setAutoFeedState] = useState(true);
  const [allowDuplicates, setAllowDuplicates] = useState(true);
  const [handScan, setHandScanState] = useState(
    () => readKv(HAND_SCAN_KEY) !== "false",
  );
  const [handScanBins, setHandScanBinsState] = useState(
    () => readKv(HAND_SCAN_BINS_KEY) === "true",
  );
  const scanDestination = useScanDestination();
  const scanPile = useScanPile();
  const scansIntoPileWhenNotRemoving = scanPile.isEnabled && !!scanPile.scope && !sorter.isReady;
  const sortsCards =
    !scansIntoPileWhenNotRemoving && (scanDestination.sortsCards || !!collection?.sortsByGame);
  const routesIntoBins = sorter.isReady || (sortsCards && handScanBins);
  const handScanActive = handScan && !sorter.isReady;

  const set = useMemo(() => {
    if (!sortsCards) return undefined;
    const forGame = (binSets ?? []).filter(
      (s) =>
        (s.game?.guid ?? undefined) === (collection?.game?.guid ?? undefined),
    );
    const chosen = forGame.find((s) => s.isActive) ?? forGame[0];
    return collection?.sortsByGame && chosen ? { ...chosen, skipSaving: true } : chosen;
  }, [binSets, collection?.game?.guid, collection?.sortsByGame, sortsCards]);
  const moduleCount = sorter.device?.moduleCount ?? 0;
  const binCount = moduleCount
    ? computeBinCount(moduleCount)
    : Math.max(0, ...(set?.bins ?? []).map((bin) => bin.binNumber));
  const configs = useMemo(
    () => (binCount && routesIntoBins ? configsFromSet(set, binCount) : []),
    [set, binCount, routesIntoBins],
  );
  const removal = useScanRemoval({
    collectionGuid: collection?.guid ?? null,
    binConfigs: configs,
  });
  const scansIntoPile = scansIntoPileWhenNotRemoving && !removal.isActive;
  const scanGame = scansIntoPile ? scanPile.game : (collection?.game ?? null);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const withCollectionCopyRuleFields = useWithCollectionCopyRuleFields(scanGame?.key);
  const needsCollectionCopyCounts = useCollectionCopyCountsEnabled();
  const withCardLanguageRuleField = useWithCardLanguageRuleField(scansIntoPile ? null : collection);
  const fieldDefinitions = useMemo(
    () =>
      withCollectionCopyRuleFields(
        withCardLanguageRuleField(
          withScanRuleFields(
            scanGame?.fieldDefinitions ?? [],
            scanGame?.foilTypes ?? [],
            scanGame?.key,
            undefined,
            presetMatchedGameOptions(set, games),
          ),
        ),
      ),
    [
      scanGame?.fieldDefinitions,
      scanGame?.foilTypes,
      scanGame?.key,
      set,
      games,
      withCardLanguageRuleField,
      withCollectionCopyRuleFields,
    ],
  );
  const soundRulePlayer = useSoundRulePlayer(
    scanGame?.guid,
    fieldDefinitions,
  );
  const playSoundForCard = soundRulePlayer.playForCard;
  const ledLightPlayer = useLedRulePlayer(
    scanGame?.guid,
    fieldDefinitions,
  );
  const ledRulePlayer = useMemo<LedRulePlayer>(
    () => ({
      flashForCard: ledLightPlayer.flashForCard,
      flashForEvent: (event) => {
        ledLightPlayer.flashForEvent(event);
        soundRulePlayer.playForEvent(event);
      },
    }),
    [ledLightPlayer, soundRulePlayer],
  );
  const needsBinContents = tracksScanBinContents(set, tracksBinCopies(configs));
  const needsCollectionCopies =
    needsCollectionCopyCounts && usesCollectionCopyRules(configs);
  const collectionGuid = collection?.guid ?? null;
  const binCountWindowsKey = useMemo(
    () => JSON.stringify(binWindowsOf(configs)),
    [configs],
  );
  const binContentsWindowsKey = useMemo(
    () => JSON.stringify(binWindowsOf(configs.filter((bin) => !bin.isCatchAll))),
    [configs],
  );

  const phaseRef = useRef<ScannerPhase>("idle");
  const runningRef = useRef(false);
  const heldArrivalRef = useRef(false);
  const capturesInProgressRef = useRef(0);
  const arrivedWhileCapturingRef = useRef(false);
  const [sorterSharpnessBaseline] = useState(createSharpnessBaseline);
  const sorterCommandsInFlightRef = useRef(0);
  const lastSorterCommandPhaseRef = useRef<SorterCommandPhase>("feeding");
  const binCountsRef = useRef(new Map<number, number>());
  const binCountsLoadedRef = useRef(false);
  const binCountsLoadRef = useRef(0);
  const binContentsLoadedRef = useRef(false);
  const [binDataReloadAttempt, setBinDataReloadAttempt] = useState(0);
  const lastCardIdRef = useRef<string | null>(null);
  const consecutiveUnmatchedScansRef = useRef(0);
  const lastScannedCardBinRef = useRef<number | null>(null);
  const storageBatchStartBinsRef = useRef(new Set<number>());
  const binStorageBatchStartsRef = useRef(new Map<number, number[]>());
  const [shownBinCounts, setShownBinCounts] = useState<ReadonlyMap<number, number>>(new Map());
  const publishBinCounts = useCallback(() => setShownBinCounts(new Map(binCountsRef.current)), []);
  const sorterCardOrientationRef = useRef<Orientation | null>(null);
  const pendingDuplicateRef = useRef<IdentifyOutcome | null>(null);
  const secondAttemptResolverRef = useRef<((choice: ScanSecondAttemptChoice) => void) | null>(null);
  const binContentsRef = useRef<BinContentCard[]>([]);
  const [orderSortBinContents, setOrderSortBinContents] = useState<BinContentCard[]>([]);
  const collectionCopiesRef = useRef<CollectionCopyCounter | null>(null);
  const collectionCopiesLoadedRef = useRef(false);
  const locallyUpdatedConfigsRef = useRef<BinConfig[] | null>(null);

  const latest = {
    sorter,
    collections,
    binSets,
    collection,
    scanGame,
    scanPile,
    scansIntoPile,
    set,
    configs,
    fieldDefinitions,
    orgSettings,
    billing,
    binRoutes,
    binHeights,
    binHeightsFailed,
    orgId,
    isScanTimingEnabled,
    capture,
    grabLiveFrame,
    speedsUpSorterScans: billing?.featureFlags?.phoneSorterScanSpeedups === true,
    saveCard,
    saveUnmatched,
    playSoundForCard,
    ledRulePlayer,
    leds,
    autoFeed,
    allowDuplicates,
    handScanActive,
    dingsAfterEveryScan: handScanActive && billing?.featureFlags?.handScanDing === true,
    usesPhoneUnmatchedScanRules:
      billing?.featureFlags?.phoneUnmatchedScans === true,
    capturesVideoFrames: billing?.featureFlags?.phoneVideoFrameCapture === true,
    tracksHandScannedCards: billing?.featureFlags?.handScanCardTracking === true,
    holdsHandScanRepeats:
      billing?.featureFlags?.handScanRepeatTap === true &&
      billing?.featureFlags?.handScanCardTracking !== true,
    removal,
    openStorageLabel,
    storageLocationGuid: collection?.sortsByGame ? undefined : scanDestination.storageLocationGuid,
    feedRetryCount:
      feederConfig?.feedRetryCount ?? DEFAULT_FEEDER_CALIBRATION.feedRetryCount,
  };
  const latestRef = useRef(latest);
  latestRef.current = latest;

  const setPhase = useCallback((next: ScannerPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const emergencyStoppedRef = useRef(false);
  const pause = useCallback(
    (reason: ScannerPauseReason, detail?: string, binNumbers: number[] = []) => {
      if (emergencyStoppedRef.current && reason !== "emergency-stop") return;
      const secondAttemptResolver = secondAttemptResolverRef.current;
      if (secondAttemptResolver) {
        secondAttemptResolverRef.current = null;
        if (reason !== "emergency-stop") heldArrivalRef.current = true;
        secondAttemptResolver("stopped");
      }
      runningRef.current = false;
      heldHandScanRepeatRef.current = null;
      setHeldHandScanRepeat(null);
      setIsRunning(false);
      setPauseReason(reason);
      setPauseDetail(detail ?? null);
      setPauseBinNumbers(binNumbers);
      setPhase("paused");
      const ledEvent = ledRuleEventForPause(reason);
      if (ledEvent) ledRulePlayer.flashForEvent(ledEvent);
      if (reason !== "user")
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        ).catch(() => {});
    },
    [setPhase, ledRulePlayer],
  );

  const [fullBinNumbers, setFullBinNumbers] = useState<number[]>([]);
  const pauseForFullBins = useCallback(
    (binNumbers: number[]) => {
      setFullBinNumbers(binNumbers);
      pause("bin-full", binNumbers.join(", "));
    },
    [pause],
  );
  const pauseForCompletePacks = useCallback(
    (configs: BinConfig[]) => {
      const set = latestRef.current.set;
      setFullBinNumbers(
        set
          ? getRepackPackBins(configs, set)
              .map((bin) => bin.binNumber)
              .sort((a, b) => a - b)
          : [],
      );
      pause("repack-complete");
    },
    [pause],
  );

  const publishOrderSortBinContents = useCallback(() => {
    if (isOrderSortMode(latestRef.current.set))
      setOrderSortBinContents(binContentsRef.current);
  }, []);

  const orderSortProgress = useMemo(
    () =>
      isOrderSortMode(set)
        ? getOrderSortProgress(set, configs, orderSortBinContents)
        : null,
    [set, configs, orderSortBinContents],
  );

  const persistedScanSettings = usePersistedScanSettings(orgId, collection);
  const scanSettingsRef = persistedScanSettings.settingsRef;
  const scanCondition = persistedScanSettings.settings.condition;
  const scanCardmarketCondition = persistedScanSettings.settings.cardmarketCondition ?? null;
  const setScanCondition = persistedScanSettings.setCondition;
  const forcedFoilType = persistedScanSettings.settings.foilType;
  const setForcedFoilType = persistedScanSettings.setFoilType;
  const forcedSetCodes = persistedScanSettings.settings.preferredSetCodes;
  const setForcedSetCodes = persistedScanSettings.setPreferredSetCodes;
  const {
    queueForcedValuesAfterCollectionSwitch,
    retainedSettingsNotice,
    dismissRetainedSettingsNotice,
    resetScanSettings,
  } = persistedScanSettings;
  useEffect(() => {
    if (isRunning) dismissRetainedSettingsNotice();
  }, [dismissRetainedSettingsNotice, isRunning]);
  const [controlCardNotice, setControlCardNotice] =
    useState<ControlCardNotice | null>(null);
  useEffect(() => {
    if (!controlCardNotice) return;
    const dismissTimer = setTimeout(
      () => setControlCardNotice(null),
      CONTROL_CARD_NOTICE_DURATION_MS,
    );
    return () => clearTimeout(dismissTimer);
  }, [controlCardNotice]);

  const lockedCollectionGuidRef = useRef<string | null>(null);
  useEffect(() => {
    const previous = lockedCollectionGuidRef.current;
    const next = collection?.guid ?? null;
    if (previous && previous !== next) {
      releaseScanLock(previous).catch(() => {});
    }
    lockedCollectionGuidRef.current = next;
  }, [collection?.guid]);
  useEffect(
    () => () => {
      const guid = lockedCollectionGuidRef.current;
      if (guid) releaseScanLock(guid).catch(() => {});
    },
    [],
  );

  const deployNotice = useDeployNotice();
  const handledDeployNoticeRef = useRef<string | null>(null);
  useEffect(() => {
    if (!deployNotice || handledDeployNoticeRef.current === deployNotice.guid)
      return;
    handledDeployNoticeRef.current = deployNotice.guid;
    const pauseOnDeploy =
      latestRef.current.orgSettings?.pauseScanningOnDeploy ?? true;
    if (runningRef.current && pauseOnDeploy) pause("deploy");
  }, [deployNotice, pause]);

  const reportSorterEvent = useCallback((event: SorterEventDetails) => {
    const ctx = latestRef.current;
    reportSerialEvent({
      ...event,
      collectionGuid: ctx.collection?.guid,
      deviceGuid: ctx.sorter.device?.guid,
    });
  }, []);

  const loadModels = useCallback(() => {
    setModelError(null);
    setModelDownloadPercent(null);
    setPhase("loading-models");
    warmScanModels((downloadedPercent) =>
      setModelDownloadPercent(
        downloadedPercent - (downloadedPercent % SCAN_MODEL_DOWNLOAD_PROGRESS_STEP_PERCENT),
      ),
    )
      .then(() => {
        setModelDownloadPercent(null);
        if (phaseRef.current === "loading-models") setPhase("ready");
      })
      .catch((err: unknown) => {
        setModelDownloadPercent(null);
        setModelError(err instanceof Error ? err.message : String(err));
        setPhase("error");
      });
  }, [setPhase]);

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  useEffect(() => {
    if (!sorter.isReady && !handScanActive && runningRef.current)
      pause("sorter-disconnected");
  }, [sorter.isReady, handScanActive, pause]);

  useEffect(() => {
    const windows: BinWindow[] = JSON.parse(binCountWindowsKey);
    binCountsLoadedRef.current = windows.length === 0;
    if (!collectionGuid || windows.length === 0) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    void fetchBinCounts(collectionGuid, windows)
      .then((counts) => {
        if (cancelled) return;
        binCountsRef.current = new Map(
          counts.map((c) => [c.binNumber, c.count]),
        );
        binStorageBatchStartsRef.current = new Map(
          counts.map((c) => [c.binNumber, c.storageBatchStarts ?? []]),
        );
        binCountsLoadRef.current += 1;
        binCountsLoadedRef.current = true;
        publishBinCounts();
      })
      .catch((error: unknown) => {
        console.warn("Loading bin counts failed, retrying", error);
        if (!cancelled)
          retryTimer = setTimeout(
            () => setBinDataReloadAttempt((n) => n + 1),
            BIN_DATA_RETRY_MS,
          );
      });
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [collectionGuid, binCountWindowsKey, binDataReloadAttempt, publishBinCounts]);

  useEffect(() => {
    locallyUpdatedConfigsRef.current = null;
  }, [configs]);

  useEffect(() => {
    binContentsRef.current = [];
    setOrderSortBinContents([]);
    binContentsLoadedRef.current = !needsBinContents;
    if (!collectionGuid || !needsBinContents) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const windows: BinWindow[] = JSON.parse(binContentsWindowsKey);
    void fetchBinContents(collectionGuid, windows)
      .then((contents) => {
        if (cancelled) return;
        binContentsRef.current = contents.map((entry) => ({
          ...entry,
          card: toRuleCard(entry.card, entry),
        }));
        binContentsLoadedRef.current = true;
        publishOrderSortBinContents();
      })
      .catch((error: unknown) => {
        console.warn("Loading bin contents failed, retrying", error);
        if (!cancelled)
          retryTimer = setTimeout(
            () => setBinDataReloadAttempt((n) => n + 1),
            BIN_DATA_RETRY_MS,
          );
      });
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [
    collectionGuid,
    binContentsWindowsKey,
    needsBinContents,
    binDataReloadAttempt,
    publishOrderSortBinContents,
  ]);

  useEffect(() => {
    collectionCopiesRef.current = null;
    collectionCopiesLoadedRef.current = !needsCollectionCopies;
    if (!collectionGuid || !needsCollectionCopies) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    void fetchCollectionCopyCounts(collectionGuid)
      .then((counts) => {
        if (cancelled) return;
        collectionCopiesRef.current = new CollectionCopyCounter(counts);
        collectionCopiesLoadedRef.current = true;
      })
      .catch((error: unknown) => {
        console.warn("Loading collection copy counts failed, retrying", error);
        if (!cancelled)
          retryTimer = setTimeout(
            () => setBinDataReloadAttempt((n) => n + 1),
            BIN_DATA_RETRY_MS,
          );
      });
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [collectionGuid, needsCollectionCopies, binDataReloadAttempt]);

  const routeFor = useCallback(
    (binNumber: number): BinRoute =>
      routeForBin(binNumber, latestRef.current.binRoutes ?? []),
    [],
  );

  const countInBin = useCallback(
    (binNumber: number) => binCountsRef.current.get(binNumber) ?? 0,
    [],
  );

  const stackInBin = useCallback((binNumber: number) => {
    const cardCount = binCountsRef.current.get(binNumber) ?? 0;
    return {
      cardCount,
      storageBatchStarts: binStorageBatchStarts(
        binStorageBatchStartsRef.current.get(binNumber),
        cardCount,
        storageBatchStartBinsRef.current.has(binNumber),
      ),
    };
  }, []);

  const binCapacity = useCallback((binNumber: number): number | null => {
    const {
      set: binSet,
      configs: binConfigs,
      binHeights: heights,
      collection: activeCollection,
    } = latestRef.current;
    const bin = binConfigs.find((c) => c.binNumber === binNumber);
    if (!bin) return null;
    const height = heights?.find((h) => h.binNumber === binNumber)?.height;
    return scanBinCapacity(
      height,
      activeCollection?.game?.cardThickness,
      binSet,
      { ...bin, claimedStorageLocation: claimedLocationBesideOtherBins(bin, binConfigs, stackInBin) },
      stackInBin(binNumber).storageBatchStarts,
    );
  }, [stackInBin]);

  const isBinFull = useCallback(
    (binNumber: number) => {
      const capacity = binCapacity(binNumber);
      return capacity != null && countInBin(binNumber) >= capacity;
    },
    [binCapacity, countInBin],
  );

  const binRoom = useCallback(
    (binNumber: number) => {
      const capacity = binCapacity(binNumber);
      return capacity == null
        ? Number.POSITIVE_INFINITY
        : capacity - countInBin(binNumber);
    },
    [binCapacity, countInBin],
  );

  const applyAutoAssign = useCallback(
    (configs: BinConfig[], target: AutoAssignTarget) => {
      const ctx = latestRef.current;
      const updatedConfigs = applyAutoAssignTarget(configs, target);
      locallyUpdatedConfigsRef.current = updatedConfigs;
      const assigned = updatedConfigs.find(
        (c) => c.binNumber === target.binNumber,
      );
      void saveBinConfig({
        binNumber: target.binNumber,
        gameGuid: ctx.collection?.game?.guid,
        rules: target.rules,
        isCatchAll: !!assigned?.isCatchAll,
        isDisabled: !!assigned?.isDisabled,
        overflowBin: assigned?.overflowBin ?? null,
      })
        .then(() =>
          queryClient.invalidateQueries({
            queryKey: binSetsQueryOptions(ctx.orgId).queryKey,
          }),
        )
        .catch((error: unknown) =>
          console.warn("Saving the learned auto-assign rule failed", error),
        );
    },
    [queryClient],
  );

  const recordPickListFound = useCallback(
    (configs: BinConfig[], update: ScanPickListUpdate, persist = true) => {
      const { orgId: activeOrgId } = latestRef.current;
      const bin = configs.find((item) => item.guid === update.binGuid);
      const updatedPickList = bin?.pickList
        ? applyPickListFound(bin.pickList, update, update.delta)
        : null;
      if (updatedPickList) {
        locallyUpdatedConfigsRef.current = configs.map((c) =>
          c.binNumber === update.binNumber
            ? { ...c, pickList: updatedPickList }
            : c,
        );
      }
      if (!persist) return;
      void markPickListFound(update.binGuid, {
        name: update.name,
        delta: update.delta,
      })
        .then(() =>
          queryClient.invalidateQueries({
            queryKey: binSetsQueryOptions(activeOrgId).queryKey,
          }),
        )
        .catch((error: unknown) =>
          console.warn("Failed to record pick list find", error),
        );
    },
    [queryClient],
  );

  const pushFeed = useCallback((entry: ScanFeedEntry) => {
    setFeed((current) => [
      entry,
      ...current
        .slice(0, SESSION_FEED_LIMIT - 1)
        .map((item, index) =>
          index >= SESSION_FEED_IMAGE_LIMIT - 1 && item.capturedImageUrl
            ? { ...item, capturedImageUrl: undefined }
            : item,
        ),
    ]);
    setSessionCount((count) => count + 1);
  }, []);

  const updateFeedEntry = useCallback(
    (scanId: string, patch: ScanFeedEntryPatch) => {
      setFeed((current) =>
        current.map((item) =>
          item.scanId === scanId ? { ...item, ...patch } : item,
        ),
      );
    },
    [],
  );

  const triggerFeedRef = useRef<() => void>(() => {});
  const triggerFeedAfterRoutedCardRef = useRef<() => void>(() => {});
  const onCardArrivedRef = useRef<() => void>(() => {});

  const continueAfterCard = useCallback(() => {
    const ctx = latestRef.current;
    if (ctx.handScanActive) {
      if (phaseRef.current !== "paused") setPhase("ready");
      return;
    }
    if (runningRef.current && ctx.autoFeed) triggerFeedRef.current();
  }, [setPhase]);

  const handleRouteResponse = useCallback(
    (response: unknown, target: RoutedCardTarget) => {
      if (emergencyStoppedRef.current) return;
      const outcome = classifyRouteReply(response);
      if (outcome.kind === "stopped") return;
      if (outcome.kind === "routed") {
        if (outcome.fedNext) return;
        if (runningRef.current && latestRef.current.autoFeed)
          triggerFeedAfterRoutedCardRef.current();
        else if (phaseRef.current === "routing") setPhase("ready");
        return;
      }
      if (outcome.kind !== "skipped") {
        reportSorterEvent({
          command: "bin",
          sent: true,
          response:
            outcome.kind === "noReply" ? null : (response as SerialReply),
          ...target,
        });
      }
      if (outcome.kind === "noLoadedCard") pause("card-missing");
      else if (outcome.kind === "hopperEmpty") pause("feeder-empty");
      else if (outcome.kind === "jam") pause("jam", String(outcome.module));
      else if (outcome.kind === "error") pause("route-failed", outcome.message);
      else pause("route-failed");
    },
    [pause, setPhase, reportSorterEvent],
  );

  const trackSorterCommand = useCallback(
    <T,>(command: Promise<T>, phase: SorterCommandPhase): Promise<T> => {
      sorterCommandsInFlightRef.current += 1;
      lastSorterCommandPhaseRef.current = phase;
      return command.finally(() => {
        sorterCommandsInFlightRef.current -= 1;
      });
    },
    [],
  );

  const sendToBin = useCallback(
    (binNumber: number, cardName?: string): Promise<boolean> => {
      const { sorter: s } = latestRef.current;
      if (phaseRef.current !== "paused") setPhase("routing");
      const feedNext =
        runningRef.current &&
        latestRef.current.autoFeed &&
        !!s.device?.pipelinedFeed;
      return trackSorterCommand(
        s.sendRoute(routeFor(binNumber), {
          feedNext,
          requireLoadedCard: true,
          overlap: feedNext && s.device?.overlappingRoutes === true,
        }),
        "routing",
      ).then((response) => {
        handleRouteResponse(response, { binNumber, cardName });
        return classifyRouteReply(response).kind === "routed";
      });
    },
    [handleRouteResponse, routeFor, setPhase, trackSorterCommand],
  );

  const forgetUnsavedBinCard = useCallback(
    (scanId: string, binNumber: number | undefined, countsLoad: number) => {
      binContentsRef.current = binContentsRef.current.filter(
        (entry) => entry.scanId !== scanId,
      );
      publishOrderSortBinContents();
      collectionCopiesRef.current?.untrack([scanId]);
      if (binNumber == null || countsLoad !== binCountsLoadRef.current) return;
      const count = binCountsRef.current.get(binNumber) ?? 0;
      binCountsRef.current.set(binNumber, Math.max(0, count - 1));
      publishBinCounts();
    },
    [publishBinCounts, publishOrderSortBinContents],
  );

  const handleSaveResult = useCallback(
    (
      result: CardSaveResult,
      scanId: string,
      binNumber: number | undefined,
      countsLoad: number,
    ) => {
      if (result.success) return;
      forgetUnsavedBinCard(scanId, binNumber, countsLoad);
      if (result.binLimitReached)
        pauseForFullBins(binNumber != null ? [binNumber] : []);
      else if (result.sorterLimitReached) pause("sorter-limit");
      else if (result.scanLimitReached) pause("scan-limit");
      else if (result.storageLocationUnavailable)
        pause("storage-unavailable", result.message);
      else pause("collection-locked", result.message);
    },
    [forgetUnsavedBinCard, pause, pauseForFullBins],
  );

  const isBinDataReady = useCallback(
    () =>
      binCountsLoadedRef.current &&
      binContentsLoadedRef.current &&
      collectionCopiesLoadedRef.current &&
      !latestRef.current.binHeightsFailed,
    [],
  );

  const scanRoutingContext = useCallback((): ScanRoutingContext => {
    const ctx = latestRef.current;
    return {
      binSet: ctx.set,
      configs: locallyUpdatedConfigsRef.current ?? ctx.configs,
      fieldDefinitions: ctx.fieldDefinitions,
      binContents: binContentsRef.current,
      countCardsInBin: countInBin,
      isBinFull,
      binRoom,
      createRuleId: () => Crypto.randomUUID(),
      startsStorageBatch: (binNumber) =>
        storageBatchStartBinsRef.current.has(binNumber),
      collectionCopies: (copy) =>
        collectionCopiesRef.current?.countsWithNewCopy(copy) ?? null,
    };
  }, [binRoom, countInBin, isBinFull]);

  const matchedScanPlanInput = useCallback(
    (
      outcome: IdentifyOutcome,
      scan: Pick<MatchedScanPlanInput, "scanId" | "scannedAt" | "card">,
    ): MatchedScanPlanInput => {
      const ctx = latestRef.current;
      return {
        ...scan,
        capturedImageUrl: outcome.capturedImageUrl ?? undefined,
        gameKey: ctx.scanGame?.key,
        isFoilStarDetectionEnabled:
          ctx.orgSettings?.foilStarDetectionEnabled ?? false,
        isYugiohEditionDetectionEnabled: detectsYugiohEditions(ctx.billing?.featureFlags),
        alternativeMatches: outcome.alternativeMatches,
        sessionFoilType: scanSettingsRef.current.foilType,
        fallbackFoilTypes: ctx.scanGame?.foilTypes ?? [],
        condition: scanSettingsRef.current.condition,
        cardmarketCondition: scanSettingsRef.current.cardmarketCondition,
        lowConfidenceMatch: outcome.matched?.lowConfidenceMatch,
        diagnostics: outcome.matched?.diagnostics,
        vectorizedOn: "web",
        deviceGuid: ctx.sorter.device?.guid,
      };
    },
    [scanSettingsRef],
  );

  const routeCardEarly = useCallback(
    (provisional: IdentifyOutcome): EarlyRoutedScan | null => {
      const ctx = latestRef.current;
      if (
        !provisional.card ||
        !provisional.matched ||
        !runningRef.current ||
        !ctx.collection ||
        !ctx.sorter.isReady ||
        !ctx.allowDuplicates ||
        ctx.scansIntoPile ||
        emergencyStoppedRef.current ||
        phaseRef.current === "paused" ||
        !isBinDataReady()
      )
        return null;
      const scanId = Crypto.randomUUID();
      const scannedAt = Date.now();
      const routingContext = scanRoutingContext();
      const bin = earlyRouteBinOf(
        [provisional.card, ...provisional.alternativeMatches].map((card) =>
          prepareMatchedScanPlan(
            matchedScanPlanInput(provisional, { scanId, scannedAt, card }),
            routingContext,
          ),
        ),
        detectsYugiohEditions(ctx.billing?.featureFlags),
      );
      if (!bin) return null;
      return {
        scanId,
        scannedAt,
        bin,
        routing: sendToBin(bin.binNumber, provisional.card.name),
      };
    },
    [isBinDataReady, matchedScanPlanInput, scanRoutingContext, sendToBin],
  );

  const handleMatched = useCallback(
    async (outcome: IdentifyOutcome, earlyRoute: EarlyRoutedScan | null = null) => {
      const ctx = latestRef.current;
      const card = outcome.card;
      if (!card || (!ctx.collection && !ctx.scansIntoPile)) return;
      lastCardIdRef.current = card.id;
      if (!earlyRoute && !isBinDataReady()) {
        pause("bin-data-unavailable");
        return;
      }
      const configs = locallyUpdatedConfigsRef.current ?? ctx.configs;
      const routingContext = scanRoutingContext();
      const plan = prepareMatchedScanPlan(
        matchedScanPlanInput(outcome, {
          scanId: earlyRoute?.scanId ?? Crypto.randomUUID(),
          scannedAt: earlyRoute?.scannedAt ?? Date.now(),
          card,
        }),
        routingContext,
        earlyRoute?.bin,
      );
      const { record, ruleCard } = plan;
      const pileScope = outcome.matched?.pileScope ?? ctx.scanPile.scope;
      if (ctx.scansIntoPile && pileScope) {
        ctx.scanPile.add(scanPileCardOf(record, pileScope));
        pushFeed({
          scanId: record.scanId,
          scannedAt: record.scannedAt,
          collectionGuid: null,
          gameKey: pileScope.gameKey,
          card,
          capturedImageUrl: record.capturedImageUrl,
          lowConfidence: record.lowConfidenceMatch,
          condition: record.condition,
          cardmarketCondition: record.cardmarketCondition,
          isFoil: record.isFoil,
          foilType: record.foilType,
          stamp: record.stamp,
          alternatives: scanPanelAlternatives(card, record.alternativeMatches),
          saveState: "inPile",
        });
        void (record.lowConfidenceMatch
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
        ).catch(() => {});
        if (ctx.dingsAfterEveryScan) playScanDoneDing();
        setTimeout(() => ctx.playSoundForCard(ruleCard), 0);
        ctx.ledRulePlayer.flashForCard(ruleCard);
        continueAfterCard();
        return;
      }
      if (!ctx.collection) return;
      const collectionGuid = ctx.collection.guid;
      let completionPauseReason: ScanCompletionPauseReason | null = null;
      let routing: Promise<boolean> = Promise.resolve(true);
      const countsLoad = binCountsLoadRef.current;
      const undoUnroutedCard = () => {
        forgetUnsavedBinCard(record.scanId, record.binNumber, countsLoad);
        queryClient.setQueryData(
          billingQueryOptions(ctx.orgId).queryKey,
          (old) =>
            old
              ? {
                  ...old,
                  cardsScannedToday: Math.max(0, old.cardsScannedToday - 1),
                }
              : old,
        );
        if (plan.pickListUpdate)
          recordPickListFound(
            locallyUpdatedConfigsRef.current ?? configs,
            { ...plan.pickListUpdate, delta: -plan.pickListUpdate.delta },
            plan.persistence.kind === "cards/sorted",
          );
      };

      const saveRoutedCard = () => {
        const saving =
          plan.persistence.kind === "cards/sorted"
            ? sendSortOnlyScan(
                ctx.orgId,
                collectionGuid,
                plan.persistence.record,
              )
            : ctx.saveCard(
                {
                  orgId: ctx.orgId,
                  collectionGuid,
                  deviceGuid: ctx.sorter.device?.guid,
                  storageLocationGuid: ctx.storageLocationGuid,
                  scannedWithSorter: ctx.sorter.isReady,
                  record: plan.persistence.record,
                },
                {
                  onQueued: () =>
                    updateFeedEntry(record.scanId, { saveState: "queued" }),
                },
              );
        const keepsCard = plan.persistence.kind === "cards";
        let isSaved = false;
        void saving
          .then((result) => {
            isSaved = result.success;
            if (keepsCard)
              updateFeedEntry(record.scanId, {
                saveState: result.success ? "saved" : "failed",
              });
            if (result.success && keepsCard) {
              const giftReveal = scanGiftRevealOf(
                record,
                {
                  source: ctx.orgSettings?.priceSource ?? DEFAULT_ORG_PRICING.source,
                  conditionMultipliers: toConditionMultipliers(
                    ctx.orgSettings?.conditionMultipliers,
                  ),
                },
                collectionGuid,
              );
              if (giftReveal) showScanGiftReveal(giftReveal);
            }
            if (!result.success)
              queryClient.setQueryData(
                billingQueryOptions(ctx.orgId).queryKey,
                (old) =>
                  old
                    ? {
                        ...old,
                        cardsScannedToday: Math.max(
                          0,
                          old.cardsScannedToday - 1,
                        ),
                      }
                    : old,
              );
            handleSaveResult(
              result,
              record.scanId,
              record.binNumber,
              countsLoad,
            );
          })
          .catch(() => {
            if (keepsCard)
              updateFeedEntry(record.scanId, { saveState: "failed" });
            pause("save-failed");
          })
          .finally(() => {
            if (plan.pickListUpdate && !(keepsCard && isSaved))
              void queryClient.invalidateQueries({
                queryKey: binSetsQueryOptions(ctx.orgId).queryKey,
              });
          });
      };

      await runScanDisposition({
        timing: scanTimingRef.current ?? undefined,
        prepare: () => plan,
        hold: async (plan) => {
          if (plan.action !== "pause") return false;
          if (plan.reason === "all-packs-complete") pauseForCompletePacks(configs);
          else if (plan.reason === "all-chaos-bins-full") {
            pauseForFullBins(getChaosBins(configs).map((bin) => bin.binNumber));
          } else pauseForFullBins(plan.bin ? [plan.bin.binNumber] : []);
          return false;
        },
        assign: (plan) => {
          if (plan.action !== "route") return;
          if (plan.autoAssignTarget)
            applyAutoAssign(configs, plan.autoAssignTarget);
          if (plan.persistence.kind === "cards")
            collectionCopiesRef.current?.track(record.scanId, record.card);
          if (record.binNumber != null) {
            claimStorageBatchStart(
              storageBatchStartBinsRef.current,
              binStorageBatchStartsRef.current,
              record.binNumber,
              countInBin(record.binNumber),
            );
            binCountsRef.current.set(
              record.binNumber,
              countInBin(record.binNumber) + 1,
            );
            publishBinCounts();
            if (
              plan.binContent &&
              tracksScanBinContents(ctx.set, tracksBinCopies(configs))
            ) {
              binContentsRef.current = [
                plan.binContent,
                ...binContentsRef.current,
              ];
              publishOrderSortBinContents();
            }
          }
          completionPauseReason = scanCompletionPauseReason(plan, {
            ...routingContext,
            binContents: binContentsRef.current,
          });
        },
        pick: (plan) => {
          if (plan.pickListUpdate)
            recordPickListFound(
              configs,
              plan.pickListUpdate,
              plan.persistence.kind === "cards/sorted",
            );
        },
        route: () => {
          consecutiveUnmatchedScansRef.current = consecutiveUnmatchedScansAfter(
            consecutiveUnmatchedScansRef.current,
            true,
          );
          pushFeed({
            scanId: record.scanId,
            scannedAt: record.scannedAt,
            collectionGuid,
            card,
            binNumber: record.binNumber,
            capturedImageUrl: record.capturedImageUrl,
            lowConfidence: record.lowConfidenceMatch,
            condition: record.condition,
            cardmarketCondition: record.cardmarketCondition,
            isFoil: record.isFoil,
            foilType: record.foilType,
            stamp: record.stamp,
            alternatives: scanPanelAlternatives(card, record.alternativeMatches),
            saveState:
              plan.persistence.kind === "cards" ? "saving" : "notSaved",
          });
          if (record.lowConfidenceMatch)
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Warning,
            ).catch(() => {});
          else
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
              () => {},
            );
          if (ctx.dingsAfterEveryScan) playScanDoneDing();
          setTimeout(() => ctx.playSoundForCard(ruleCard), 0);
          ctx.ledRulePlayer.flashForCard(ruleCard);
          queryClient.setQueryData(
            billingQueryOptions(ctx.orgId).queryKey,
            (old) =>
              old
                ? { ...old, cardsScannedToday: old.cardsScannedToday + 1 }
                : old,
          );

          if (completionPauseReason === "all-packs-complete")
            pauseForCompletePacks(configs);
          else if (completionPauseReason)
            pause(
              completionPauseReason === "order-sort-all-copies-scanned"
                ? "order-sort-extra-copy"
                : "order-sort-not-on-list",
              card.name,
              record.binNumber != null ? [record.binNumber] : [],
            );
          if (record.binNumber != null)
            lastScannedCardBinRef.current = record.binNumber;
          if (earlyRoute) routing = earlyRoute.routing;
          else if (record.binNumber != null && ctx.sorter.isReady)
            routing = sendToBin(record.binNumber, card.name);
          else if (!completionPauseReason) continueAfterCard();
        },
        persist: () => {
          void routing.then((routed) => {
            if (routed) {
              saveRoutedCard();
              return;
            }
            undoUnroutedCard();
            updateFeedEntry(record.scanId, { saveState: "notSaved" });
          });
        },
        complete: () => {},
      });
    },
    [
      applyAutoAssign,
      continueAfterCard,
      countInBin,
      forgetUnsavedBinCard,
      handleSaveResult,
      isBinDataReady,
      matchedScanPlanInput,
      pause,
      publishOrderSortBinContents,
      pushFeed,
      queryClient,
      recordPickListFound,
      scanRoutingContext,
      sendToBin,
      updateFeedEntry,
    ],
  );

  const handleUnmatched = useCallback(
    async (outcome: IdentifyOutcome) => {
      const ctx = latestRef.current;
      if (ctx.scansIntoPile) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => {});
        continueAfterCard();
        return;
      }
      if (!ctx.collection) return;
      if (ctx.usesPhoneUnmatchedScanRules && ctx.handScanActive) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => {});
        continueAfterCard();
        return;
      }
      const collectionGuid = ctx.collection.guid;
      const scanId = Crypto.randomUUID();
      const scannedAt = Date.now();
      const countsLoad = binCountsLoadRef.current;
      let routing: Promise<boolean> = Promise.resolve(true);
      await runScanDisposition({
        timing: scanTimingRef.current ?? undefined,
        prepare: () =>
          prepareUnmatchedScanPlan(
            {
              scanId,
              scannedAt,
              capturedImageUrl: outcome.capturedImageUrl ?? undefined,
              vectorizedOn: "web",
              diagnostics: outcome.noMatch?.diagnostics,
              embedding: outcome.noMatch?.embedding,
            },
            {
              binSet: ctx.set,
              configs: locallyUpdatedConfigsRef.current ?? ctx.configs,
              fieldDefinitions: ctx.fieldDefinitions,
              binContents: binContentsRef.current,
              countCardsInBin: countInBin,
              isBinFull,
              binRoom,
              createRuleId: () => Crypto.randomUUID(),
              startsStorageBatch: (binNumber) =>
                storageBatchStartBinsRef.current.has(binNumber),
            },
          ),
        hold: async (plan) => {
          pauseForFullBins(plan.bin ? [plan.bin.binNumber] : []);
          return false;
        },
        assign: (plan) => {
          const binNumber = plan.record.binNumber;
          if (binNumber == null) return;
          claimStorageBatchStart(
            storageBatchStartBinsRef.current,
            binStorageBatchStartsRef.current,
            binNumber,
            countInBin(binNumber),
          );
          binCountsRef.current.set(binNumber, countInBin(binNumber) + 1);
          publishBinCounts();
        },
        pick: () => {},
        route: (plan) => {
          pushFeed({
            scanId: plan.record.scanId,
            scannedAt: plan.record.scannedAt,
            collectionGuid,
            card: null,
            binNumber: plan.record.binNumber,
            capturedImageUrl: plan.record.capturedImageUrl,
            alternatives: [],
            saveState: plan.persistence.kind === "none" ? "notSaved" : "saving",
          });
          consecutiveUnmatchedScansRef.current = consecutiveUnmatchedScansAfter(
            consecutiveUnmatchedScansRef.current,
            false,
          );
          const pausesForUnmatchedScans =
            runningRef.current &&
            ctx.sorter.isReady &&
            ctx.usesPhoneUnmatchedScanRules &&
            pausesForConsecutiveUnmatchedScans(
              consecutiveUnmatchedScansRef.current,
            );
          if (pausesForUnmatchedScans) {
            consecutiveUnmatchedScansRef.current = 0;
            pause("no-match");
          } else {
            ctx.ledRulePlayer.flashForEvent("noMatch");
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Error,
            ).catch(() => {});
          }
          lastCardIdRef.current = null;
          if (plan.record.binNumber != null)
            lastScannedCardBinRef.current = plan.record.binNumber;
          if (plan.record.binNumber != null && ctx.sorter.isReady)
            routing = sendToBin(plan.record.binNumber);
          else if (!pausesForUnmatchedScans) continueAfterCard();
        },
        persist: (plan) => {
          void routing.then((routed) => {
            if (!routed) {
              forgetUnsavedBinCard(scanId, plan.record.binNumber, countsLoad);
              updateFeedEntry(scanId, { saveState: "notSaved" });
              return;
            }
            if (plan.persistence.kind === "none") return;
            void ctx
              .saveUnmatched(
                {
                  orgId: ctx.orgId,
                  collectionGuid,
                  deviceGuid: ctx.sorter.device?.guid,
                  record: plan.persistence.record,
                },
                {
                  onQueued: () => updateFeedEntry(scanId, { saveState: "queued" }),
                },
              )
              .then((result) => {
                updateFeedEntry(scanId, {
                  saveState: result.success ? "saved" : "failed",
                });
                handleSaveResult(
                  result,
                  scanId,
                  plan.record.binNumber,
                  countsLoad,
                );
              })
              .catch(() => {
                updateFeedEntry(scanId, { saveState: "failed" });
                pause("save-failed");
              });
          });
        },
        complete: () => {},
      });
    },
    [
      binRoom,
      continueAfterCard,
      countInBin,
      forgetUnsavedBinCard,
      handleSaveResult,
      isBinFull,
      pause,
      pauseForCompletePacks,
      pauseForFullBins,
      pushFeed,
      sendToBin,
      updateFeedEntry,
    ],
  );

  const routeControlCard = useCallback(
    (command: ScannerControlCommand | null) => {
      const ctx = latestRef.current;
      lastCardIdRef.current = null;
      const binNumber = resolveControlCardBinNumber(
        ctx.configs,
        command,
        lastScannedCardBinRef.current,
      );
      if (command?.endBatch && binNumber != null)
        storageBatchStartBinsRef.current.add(binNumber);
      if (binNumber != null && ctx.sorter.isReady) sendToBin(binNumber);
      else continueAfterCard();
    },
    [continueAfterCard, sendToBin],
  );

  const applyControlCode = useCallback(
    async (command: ScannerControlCommand | null) => {
      const ctx = latestRef.current;
      const problem = command
        ? findScannerControlCommandProblem(command, {
            collections: ctx.collections ?? [],
            presets: ctx.binSets ?? [],
            activeCollectionGuid: ctx.collection?.guid,
          })
        : "unreadable";
      if (!command || problem) {
        pause(`control-card-${problem ?? "unreadable"}` as const);
        routeControlCard(null);
        return;
      }

      if (command.pauseScanner) pause("control-card");
      if (command.autoFeed !== undefined) {
        setAutoFeedState(command.autoFeed);
        latestRef.current = {
          ...latestRef.current,
          autoFeed: command.autoFeed,
        };
      }
      if (command.allowDuplicates !== undefined)
        setAllowDuplicates(command.allowDuplicates);
      if (command.condition) setScanCondition(command.condition);
      const switchesCollection =
        !!command.collectionGuid &&
        command.collectionGuid !== ctx.collection?.guid;
      if (switchesCollection && ctx.collection) {
        queueForcedValuesAfterCollectionSwitch({
          forcedFoilType: command.forcedFoilType,
          forcedSetCode: command.forcedSetCode,
        });
      } else {
        if (command.forcedFoilType !== undefined)
          setForcedFoilType(command.forcedFoilType);
        if (command.forcedSetCode !== undefined) {
          setForcedSetCodes(
            command.forcedSetCode ? [command.forcedSetCode] : [],
          );
        }
      }
      try {
        if (switchesCollection && command.collectionGuid)
          setScanTargetGuid(command.collectionGuid);
        const preset = ctx.binSets?.find(
          (binSet) => binSet.guid === command.presetGuid,
        );
        if (preset && !preset.isActive) {
          const nextBinSets = await activateBinSet(preset.guid);
          queryClient.setQueryData(
            binSetsQueryOptions(ctx.orgId).queryKey,
            nextBinSets,
          );
        }
      } catch {
        queueForcedValuesAfterCollectionSwitch(null);
        pause("control-card-switch-failed");
        routeControlCard(null);
        return;
      }
      setControlCardNotice({ noticeId: Crypto.randomUUID(), command });
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
      routeControlCard(command);
    },
    [
      pause,
      queryClient,
      queueForcedValuesAfterCollectionSwitch,
      routeControlCard,
      setForcedFoilType,
      setForcedSetCodes,
      setScanCondition,
      setScanTargetGuid,
    ],
  );

  const captureStillSorterCard = useCallback(async (): Promise<LiveDetectedFrame | null> => {
    const ctx = latestRef.current;
    const { device } = ctx.sorter;
    const settled = await captureStillCardFrame<LiveDetectedFrame>({
      observeFrame: async () => {
        const image = await ctx.grabLiveFrame();
        try {
          const { detection, pixels } = await detectCornersWithPixels(image, image.width, image.height);
          return {
            frame: { image, detection, pixels, retain: () => {} },
            observation: {
              cardPresent: detection.cardPresent,
              contour: detection.contour,
              frameLongSidePx: Math.max(image.width, image.height),
              sharpness: detection.sharpness,
            },
          };
        } catch (error) {
          image.dispose();
          throw error;
        }
      },
      releaseFrame: (frame) => frame.image.dispose(),
      minimumWaitMs: device?.captureSettleDelayMs ?? DEFAULT_CAPTURE_SETTLE_DELAY_MS,
      stillCardTimeoutMs:
        device?.captureStillCardTimeoutMs ?? DEFAULT_CAPTURE_STILL_CARD_TIMEOUT_MS,
      sharpnessBaseline: sorterSharpnessBaseline,
    });
    if (settled && !ctx.capturesVideoFrames) {
      settled.image.dispose();
      return null;
    }
    return settled;
  }, [sorterSharpnessBaseline]);

  const runCaptureWithFrameSource = useCallback(async (
    ctx: typeof latestRef.current,
    takeFrame: () => Promise<CapturedFrame>,
    waitForStillCard: () => Promise<void>,
  ) => {
    const expectsDifferentCard = expectsDifferentHandScanCardRef.current;
    expectsDifferentHandScanCardRef.current = false;
    const isLastHandScanCardAgain = (card: IdentifyOutcome["card"]) =>
      expectsDifferentCard && !!card && lastHandScanCardIdRef.current === card.id;
    if (!ctx.collection && !ctx.scansIntoPile) return;
    const device = ctx.sorter.device;
    const atLimit =
      !!ctx.billing &&
      ctx.billing.dailyLimit != null &&
      ctx.billing.cardsScannedToday >= ctx.billing.dailyLimit;
    if (atLimit) {
      pause("scan-limit");
      return;
    }
    setPhase("capturing");
    const timing = ctx.isScanTimingEnabled
      ? createPhoneScanTiming(scanTimingSessionId)
      : undefined;
    scanTimingRef.current = timing ?? null;
    if (ctx.sorter.isReady)
      await measureScanTiming(timing, "captureAndSettle", () =>
        ctx.speedsUpSorterScans
          ? waitForStillCard()
          : delay(device?.captureSettleDelayMs ?? DEFAULT_FIXED_CAPTURE_SETTLE_DELAY_MS),
      );
    setPhase("identifying");
    let earlyRoute: EarlyRoutedScan | null = null;
    const canRouteEarly =
      ctx.speedsUpSorterScans &&
      ctx.sorter.isReady &&
      (device?.matchesNeeded ?? DEFAULT_MATCHES_NEEDED) <= 1;
    const gameKey = ctx.scanGame?.key ?? "";
    const pileScope = ctx.scansIntoPile ? ctx.scanPile.scope : null;
    const secondAttemptSettings =
      ctx.sorter.isReady && !ctx.handScanActive && !ctx.scansIntoPile
        ? scanSecondAttemptSettings(ctx.orgSettings)
        : null;
    const holdsHandScanRepeats =
      ctx.handScanActive && ctx.holdsHandScanRepeats && runningRef.current;
    heldHandScanRepeatRef.current = null;
    setHeldHandScanRepeat(null);
    const capturedForScan: { frame: CapturedFrame | null }[] = [];
    let workflowOutcome = "failed";
    try {
      workflowOutcome = await runScanWorkflow<{ frame: CapturedFrame | null }, IdentifyOutcome>({
        timing,
        controlStage: "after-miss",
        capture: async () => {
          const captured: { frame: CapturedFrame | null } = { frame: null };
          capturedForScan.push(captured);
          return captured;
        },
        readControl: (captured) =>
          captured.frame ? readScannerQrText(captured.frame) : null,
        applyOtherCode: (text) => {
          const storageLabel = parseStorageLabelUrl(text);
          if (storageLabel) {
            pause("user");
            ctx.openStorageLabel(storageLabel);
            return true;
          }
          const shareLink = parseShareLinkUrl(text);
          const publicShareLink = shareLink ? null : parsePublicShareLinkUrl(text);
          const shortCode =
            shareLink || publicShareLink ? null : parseShortLinkUrl(text, shortLinkBaseUrls());
          if (!shareLink && !publicShareLink && !shortCode) return false;
          pause("user");
          router.push({
            pathname: "/shared-link",
            params: shareLink
              ? { ...shareLink }
              : publicShareLink
                ? { publicLinkGuid: publicShareLink.linkGuid }
                : { shortCode },
          });
          return true;
        },
        applyControl: applyControlCode,
        ...(canRouteEarly && {
          routeEarly: (provisional: IdentifyOutcome) => {
            earlyRoute = routeCardEarly(provisional);
            return earlyRoute !== null;
          },
        }),
        identify: async (captured, offerEarlyRoute) => {
          const isSorterScan = ctx.sorter.isReady;
          let controlCheck: Promise<unknown> = Promise.resolve();
          const offerUnlessControlCard = async (provisional: IdentifyOutcome) => {
            if (!captured.frame) return;
            const reading = readScannerQrText(captured.frame);
            controlCheck = reading.catch(() => null);
            if (!(await reading)) offerEarlyRoute(provisional);
          };
          const outcome = await identifyCard(
            async () => (captured.frame = await takeFrame()),
            {
              scope: {
                collectionGuid: pileScope ? null : ctx.collection!.guid,
                pileScope: pileScope ?? undefined,
                preferredSetCodes: scanSettingsRef.current.preferredSetCodes,
                preferredFoilType: scanSettingsRef.current.foilType,
                matchGameKeys: presetMatchGameKeys(ctx.set),
              },
              matchesNeeded: device?.matchesNeeded ?? DEFAULT_MATCHES_NEEDED,
              checkBothOrientations:
                device?.checkBothOrientations ??
                DEFAULT_CHECK_BOTH_ORIENTATIONS,
              ocrMode: scanOcrMode(
                ctx.orgSettings,
                !ctx.collection?.sortsByGame && (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0,
                readsPrintedLanguageEveryScan(
                  pileScope ? { matchAllLanguages: pileScope.lang === CARD_SEARCH_ALL_LANGUAGES } : ctx.collection,
                  gameKey,
                ),
              ),
              gameKey: gameKey || null,
              preferredOrientation: isSorterScan ? sorterCardOrientationRef.current : "upright",
              savesFullResolutionPhoto: ctx.orgSettings?.saveFullResolutionScanPhotos === true,
              timing,
              onImageMatchBeforeText: canRouteEarly ? offerUnlessControlCard : undefined,
              routesEarlyBeforeEveryScanText:
                canRouteEarly && !readsPrintedLanguageEveryScan(ctx.collection, gameKey),
            },
            device?.scanRegion ?? DEFAULT_SCAN_REGION,
          ).finally(() => controlCheck);
          if (isSorterScan && outcome.matchedOrientation) {
            sorterCardOrientationRef.current = outcome.matchedOrientation;
          }
          if (pileScope && outcome.matched) return { ...outcome, matched: { ...outcome.matched, pileScope } };
          return outcome;
        },
        card: (outcome) => outcome.card,
        isRemoval: () => latestRef.current.removal.isActive,
        remove: async (outcome) => {
          if (isLastHandScanCardAgain(outcome.card)) {
            continueAfterCard();
            return;
          }
          lastHandScanCardIdRef.current = outcome.card?.id ?? null;
          const catchAllBinNumber =
            getCatchAllBin(ctx.configs)?.binNumber ?? null;
          let removalTargetBin = catchAllBinNumber;
          if (outcome.card) {
            if (ctx.dingsAfterEveryScan) playScanDoneDing();
            const wasQueued =
              await latestRef.current.removal.queueMatchedCardForRemoval(
                outcome.card,
                outcome.alternativeMatches,
              );
            if (wasQueued)
              removalTargetBin = latestRef.current.removal.removalBinNumber;
          } else {
            latestRef.current.removal.showNoMatchNotice();
          }
          if (latestRef.current.sorter.isReady && removalTargetBin != null) {
            sendToBin(removalTargetBin, outcome.card?.name);
          } else {
            continueAfterCard();
          }
        },
        isDuplicate: (card) =>
          isLastHandScanCardAgain(card) ||
          (lastCardIdRef.current === card.id &&
            (!latestRef.current.allowDuplicates || holdsHandScanRepeats)),
        duplicate: (outcome) => {
          if (isLastHandScanCardAgain(outcome.card)) {
            continueAfterCard();
            return;
          }
          if (holdsHandScanRepeats) {
            heldHandScanRepeatRef.current = outcome;
            setHeldHandScanRepeat({ cardName: outcome.card?.name ?? "" });
            continueAfterCard();
            return;
          }
          pendingDuplicateRef.current = outcome;
          pause("duplicate");
        },
        ...(secondAttemptSettings && {
            secondAttempt: {
              ...secondAttemptSettings,
              isAmbiguous: (outcome: IdentifyOutcome) => outcome.matched?.lowConfidenceMatch === true,
              hold: (outcome: IdentifyOutcome, reason: ScanSecondAttemptReason) => {
                pause(SECOND_ATTEMPT_PAUSE_REASONS[reason], outcome.card?.name);
                return new Promise<ScanSecondAttemptChoice>((resolve) => {
                  secondAttemptResolverRef.current = resolve;
                });
              },
            },
          }),
        matched: (outcome) => {
          lastHandScanCardIdRef.current = outcome.card?.id ?? null;
          return handleMatched(outcome, earlyRoute);
        },
        unmatched: (outcome) => {
          lastHandScanCardIdRef.current = null;
          return handleUnmatched(outcome);
        },
      });
      if (!runningRef.current && phaseRef.current !== "paused")
        setPhase("ready");
    } catch (err) {
      pause(
        err instanceof ScanIdentifyRequestError ? "identify-failed" : "route-failed",
        err instanceof Error ? err.message : String(err),
      );
    } finally {
      for (const captured of capturedForScan) captured.frame?.image.dispose();
      if (scanTimingRef.current === timing) scanTimingRef.current = null;
      timing?.finish(workflowOutcome);
    }
  }, [
    applyControlCode,
    continueAfterCard,
    handleMatched,
    handleUnmatched,
    pause,
    routeCardEarly,
    scanTimingSessionId,
    sendToBin,
    setPhase,
  ]);

  const runCapture = useCallback(async () => {
    const ctx = latestRef.current;
    let stillLiveFrame = stillLiveFrameRef.current;
    stillLiveFrameRef.current = null;
    capturesInProgressRef.current += 1;
    try {
      await runCaptureWithFrameSource(
        ctx,
        () => {
          const liveFrame = stillLiveFrame;
          stillLiveFrame = null;
          return liveFrame
            ? liveImageToCapturedFrame(liveFrame.image, liveFrame.detection)
            : ctx.capture();
        },
        async () => {
          const settled = await captureStillSorterCard();
          stillLiveFrame?.image.dispose();
          stillLiveFrame = settled;
        },
      );
    } finally {
      stillLiveFrame?.image.dispose();
      capturesInProgressRef.current -= 1;
      if (capturesInProgressRef.current === 0 && arrivedWhileCapturingRef.current) {
        arrivedWhileCapturingRef.current = false;
        if (!emergencyStoppedRef.current) onCardArrivedRef.current();
      }
    }
  }, [captureStillSorterCard, runCaptureWithFrameSource]);

  const isFeedStopRequested = useCallback(
    () => emergencyStoppedRef.current || phaseRef.current === "paused",
    [],
  );

  const handleFeedResult = useCallback(
    (reply: SerialReply | null, command: FeedCommand = "auto-feed") => {
      if (emergencyStoppedRef.current) return;
      const outcome = classifyFeedReply(reply);
      if (outcome.kind === "stopped") {
        emergencyStoppedRef.current = true;
        pause("emergency-stop", "stopped");
        return;
      }
      if (outcome.kind === "cardArrived") {
        onCardArrivedRef.current();
        return;
      }
      if (outcome.kind === "noCardDetected" && isFeedStopRequested()) return;
      reportSorterEvent({ command, sent: true, response: reply });
      if (outcome.kind === "hopperEmpty") pause("feeder-empty");
      else if (outcome.kind === "error") pause("feed-failed", outcome.message);
      else if (outcome.kind === "noCardDetected") pause("no-card");
      else pause("feed-failed");
    },
    [isFeedStopRequested, pause, reportSorterEvent],
  );

  const feedWithConfiguredRetries = useCallback(
    (retryCount: number) =>
      feedWithRetries(
        () => latestRef.current.sorter.feed(),
        (reply) => reply,
        retryCount,
        isFeedStopRequested,
      ),
    [isFeedStopRequested],
  );

  const triggerFeed = useCallback(() => {
    setPhase("feeding");
    void trackSorterCommand(
      feedWithConfiguredRetries(latestRef.current.feedRetryCount),
      "feeding",
    ).then(handleFeedResult);
  }, [feedWithConfiguredRetries, handleFeedResult, setPhase, trackSorterCommand]);
  triggerFeedRef.current = triggerFeed;

  const triggerFeedAfterRoutedCard = useCallback(() => {
    setPhase("feeding");
    void trackSorterCommand(feedNextCardAfterRoutedCard({
      readSensors: () => latestRef.current.sorter.readSensors(),
      feedOnce: () => latestRef.current.sorter.feed(),
      feedOnceRequiringEmptyModuleOne: isFirmwareFeatureSupported(
        latestRef.current.sorter.firmwareVersion,
        "sensorCheckedCommands",
      )
        ? () => latestRef.current.sorter.feedRequiringEmptyModuleOne()
        : undefined,
      replyOf: (reply) => reply,
      retryCount: latestRef.current.feedRetryCount,
      isStopRequested: isFeedStopRequested,
    }), "feeding").then((outcome) => {
      if (outcome.kind === "stuckInModuleOne") {
        pause("card-stuck-in-module-one");
        return;
      }
      handleFeedResult(outcome.result);
    });
  }, [handleFeedResult, pause, setPhase, trackSorterCommand]);
  triggerFeedAfterRoutedCardRef.current = triggerFeedAfterRoutedCard;

  const onCardArrived = useCallback(() => {
    if (!runningRef.current) {
      heldArrivalRef.current = true;
      return;
    }
    if (capturesInProgressRef.current > 0) {
      arrivedWhileCapturingRef.current = true;
      return;
    }
    void runCapture();
  }, [runCapture]);
  onCardArrivedRef.current = onCardArrived;

  useSorterMessage((message) => {
    const fields = message as SerialReply | null;
    if (fields?.error === SERIAL_JAM_ERROR && runningRef.current) {
      reportSorterEvent({ command: "jam", sent: true, response: fields });
      pause("jam", fields.module != null ? String(fields.module) : undefined);
      return;
    }
    if (!isFedEvent(message)) return;
    if (!runningRef.current) {
      if (!message.error) heldArrivalRef.current = true;
      return;
    }
    const { feedRetryCount } = latestRef.current;
    if (feedRetryCount > 0 && isFeedTimeoutReply(message)) {
      setPhase("feeding");
      void trackSorterCommand(
        feedWithConfiguredRetries(feedRetryCount - 1),
        "feeding",
      ).then(handleFeedResult);
      return;
    }
    handleFeedResult(message);
  });

  const canStart =
    (!!collection || scansIntoPile) &&
    (sorter.isReady || handScanActive) &&
    !modelError &&
    phase !== "loading-models" &&
    !isRunning;

  const start = useCallback(() => {
    const ctx = latestRef.current;
    if (emergencyStoppedRef.current) return;
    if ((!ctx.collection && !ctx.scansIntoPile) || (!ctx.sorter.isReady && !ctx.handScanActive)) return;
    runningRef.current = true;
    setIsRunning(true);
    setPauseReason(null);
    setPauseDetail(null);
    const secondAttemptResolver = secondAttemptResolverRef.current;
    if (secondAttemptResolver) {
      secondAttemptResolverRef.current = null;
      setPhase("identifying");
      secondAttemptResolver("sortAnyway");
      return;
    }
    const duplicate = pendingDuplicateRef.current;
    if (duplicate) {
      pendingDuplicateRef.current = null;
      void handleMatched(duplicate);
      return;
    }
    if (heldArrivalRef.current) {
      heldArrivalRef.current = false;
      onCardArrivedRef.current();
      return;
    }
    if (sorterCommandsInFlightRef.current > 0) {
      setPhase(lastSorterCommandPhaseRef.current);
      return;
    }
    if (ctx.handScanActive || !ctx.autoFeed) {
      setPhase("ready");
      return;
    }
    const feedRequest = ++firstFeedRequestRef.current;
    setPhase("feeding");
    void ctx.leds.lightBeforeFirstFeed().then(() => {
      if (feedRequest === firstFeedRequestRef.current && runningRef.current) triggerFeed();
    });
  }, [handleMatched, setPhase, triggerFeed]);

  const pauseByUser = useCallback(() => pause("user"), [pause]);

  const tryScanAgain = useCallback(() => {
    const secondAttemptResolver = secondAttemptResolverRef.current;
    if (!secondAttemptResolver || emergencyStoppedRef.current) return;
    secondAttemptResolverRef.current = null;
    runningRef.current = true;
    setIsRunning(true);
    setPauseReason(null);
    setPauseDetail(null);
    setPhase("capturing");
    secondAttemptResolver("tryAgain");
  }, [setPhase]);

  useEffect(
    () => () => {
      secondAttemptResolverRef.current?.("stopped");
      secondAttemptResolverRef.current = null;
    },
    [],
  );

  const emergencyStop = useCallback(async () => {
    const { sorter: s } = latestRef.current;
    emergencyStoppedRef.current = true;
    if (!isFirmwareFeatureSupported(s.firmwareVersion, "emergencyStop")) {
      pause("emergency-stop", "unsupported");
      return;
    }
    pause("emergency-stop", "stopped");
    if (!(await s.sendEmergencyStop())) setPauseDetail("unconfirmed");
  }, [pause]);

  const resetAfterEmergencyStop = useCallback(async () => {
    if (!(await latestRef.current.sorter.sendNeutral())) {
      setPauseDetail("resetFailed");
      return false;
    }
    emergencyStoppedRef.current = false;
    setPauseReason("user");
    setPauseDetail(null);
    return true;
  }, []);

  const emptyBinsInSession = useCallback(async (binNumbers: number[]): Promise<boolean> => {
    const ctx = latestRef.current;
    if (binNumbers.length === 0) return false;
    try {
      const collectionGuid = ctx.collection?.guid;
      const storesInClaimedLocations =
        !!collectionGuid &&
        storesEmptiedBinCards(ctx.set) &&
        ctx.configs.some((config) => config.claimedStorageLocation != null);
      await emptyBins(
        binNumbers,
        ctx.collection?.game?.guid,
        { collectionGuid, storeInClaimedLocations: storesInClaimedLocations },
      );
    } catch {
      return false;
    }
    for (const binNumber of binNumbers) {
      binCountsRef.current.set(binNumber, 0);
      binStorageBatchStartsRef.current.delete(binNumber);
    }
    publishBinCounts();
    const emptiedBins = new Set(binNumbers);
    binContentsRef.current = binContentsRef.current.filter(
      (entry) => !emptiedBins.has(entry.binNumber),
    );
    publishOrderSortBinContents();
    binCountsLoadRef.current += 1;
    await queryClient.invalidateQueries({
      queryKey: binSetsQueryOptions(ctx.orgId).queryKey,
    });
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    return true;
  }, [publishBinCounts, publishOrderSortBinContents, queryClient]);

  const markFullBinsEmpty = useCallback(async (): Promise<boolean> => {
    if (!(await emptyBinsInSession(fullBinNumbers))) return false;
    setFullBinNumbers([]);
    start();
    return true;
  }, [emptyBinsInSession, fullBinNumbers, start]);

  const binsHoldingCards = useCallback(
    () =>
      latestRef.current.configs
        .map((config) => config.binNumber)
        .filter((binNumber) => (binCountsRef.current.get(binNumber) ?? 0) > 0),
    [],
  );

  const binFillLevels = useMemo(() => {
    const stackOf = (binNumber: number) => {
      const cardCount = shownBinCounts.get(binNumber) ?? 0;
      return {
        cardCount,
        storageBatchStarts: binStorageBatchStarts(
          binStorageBatchStartsRef.current.get(binNumber),
          cardCount,
          storageBatchStartBinsRef.current.has(binNumber),
        ),
      };
    };
    return configs
        .map((bin): BinFillLevel => {
          const count = shownBinCounts.get(bin.binNumber) ?? 0;
          const capacity = scanBinCapacity(
            binHeights?.find((height) => height.binNumber === bin.binNumber)?.height,
            collection?.game?.cardThickness,
            set,
            { ...bin, claimedStorageLocation: claimedLocationBesideOtherBins(bin, configs, stackOf) },
            stackOf(bin.binNumber).storageBatchStarts,
          );
          return { binNumber: bin.binNumber, count, capacity, percent: binFillPercent(count, capacity) };
        })
        .filter((level) => level.count > 0 || !configs.find((bin) => bin.binNumber === level.binNumber)?.isDisabled)
        .sort((first, second) => first.binNumber - second.binNumber);
  }, [binHeights, collection?.game?.cardThickness, configs, set, shownBinCounts]);

  const scanOnce = useCallback(() => {
    if (runningRef.current || capturesInProgressRef.current > 0) return;
    void runCapture();
  }, [runCapture]);

  const addHeldHandScanRepeat = useCallback(() => {
    const repeat = heldHandScanRepeatRef.current;
    if (!repeat || !runningRef.current || phaseRef.current !== "ready") return;
    heldHandScanRepeatRef.current = null;
    setHeldHandScanRepeat(null);
    void handleMatched(repeat);
  }, [handleMatched]);

  const feedOnce = useCallback(async () => {
    if (!latestRef.current.sorter.isReady || !latestRef.current.collection)
      return;
    if (runningRef.current) {
      if (!latestRef.current.autoFeed && phaseRef.current === "ready")
        triggerFeed();
      return;
    }
    if (capturesInProgressRef.current > 0) return;
    setPhase("feeding");
    const reply = await feedWithConfiguredRetries(
      latestRef.current.feedRetryCount,
    );
    if (!reply || reply.empty || reply.error || reply.detected === false) {
      handleFeedResult(reply, "feeder");
      return;
    }
    await runCapture();
  }, [
    feedWithConfiguredRetries,
    handleFeedResult,
    runCapture,
    setPhase,
    triggerFeed,
  ]);

  const setAutoFeed = useCallback(
    (value: boolean) => {
      setAutoFeedState(value);
      latestRef.current = { ...latestRef.current, autoFeed: value };
      if (value && runningRef.current && phaseRef.current === "ready")
        triggerFeed();
    },
    [triggerFeed],
  );

  const [handScanCardTracker] = useState(() =>
    createHandScanCardTracker({ sharpnessBaseline: createSharpnessBaseline() }),
  );
  useEffect(() => {
    if (!handScanActive) handScanCardTracker.reset();
  }, [handScanActive, handScanCardTracker]);

  const captureQueuedHandScanCard = useCallback(() => {
    const ctx = latestRef.current;
    if (!runningRef.current || phaseRef.current !== "ready") return;
    let queued = queuedHandScanCardsRef.current.shift();
    while (queued && queued.scanTargetKey !== handScanTargetKey(ctx)) {
      queued.liveFrame.image.dispose();
      queued = queuedHandScanCardsRef.current.shift();
    }
    if (!queued) return;
    stillLiveFrameRef.current?.image.dispose();
    stillLiveFrameRef.current = queued.liveFrame;
    expectsDifferentHandScanCardRef.current = queued.expectsDifferentCard;
    void runCapture();
  }, [runCapture]);

  const trackHandScannedCard = useCallback(
    (corners: LiveCorners | null, liveFrame: LiveDetectedFrame): LiveDetectionCadence => {
      const ctx = latestRef.current;
      captureQueuedHandScanCard();
      const { width: frameWidth, height: frameHeight } = liveFrame.image;
      const canCapture =
        runningRef.current &&
        (phaseRef.current === "ready" ||
          (ctx.capturesVideoFrames &&
            HAND_SCAN_QUEUEING_PHASES.includes(phaseRef.current) &&
            queuedHandScanCardsRef.current.length < MOBILE_HAND_SCAN_MAX_QUEUED_CARDS));
      const capture = handScanCardTracker.update({
        contour: corners?.contour ?? null,
        frameWidth,
        frameHeight,
        sharpness: liveFrame.detection.sharpness,
        fingerprintAt: (contour) =>
          cardFingerprint(liveFrame.pixels, contour, frameWidth, frameHeight),
        canCapture,
      });
      setHoldStillProgress(
        capture ? 1 : canCapture ? handScanCardTracker.holdStillProgress() : 0,
      );
      if (capture) {
        void Haptics.selectionAsync().catch(() => {});
        if (ctx.capturesVideoFrames) {
          liveFrame.retain();
          queuedHandScanCardsRef.current.push({
            liveFrame,
            expectsDifferentCard: capture.expectsDifferentCard,
            scanTargetKey: handScanTargetKey(ctx),
          });
          captureQueuedHandScanCard();
        } else {
          expectsDifferentHandScanCardRef.current = capture.expectsDifferentCard;
          void runCapture();
        }
      }
      return handScanCardTracker.needsFastObservation() ? "fast" : "normal";
    },
    [captureQueuedHandScanCard, handScanCardTracker, runCapture],
  );

  const handScanTrackerRef = useRef(createHandScanTracker());
  const trackLiveCorners = useCallback(
    (corners: LiveCorners | null, liveFrame: LiveDetectedFrame | null): LiveDetectionCadence => {
      if (!latestRef.current.handScanActive) return "normal";
      if (latestRef.current.tracksHandScannedCards)
        return liveFrame ? trackHandScannedCard(corners, liveFrame) : "normal";
      const canCapture = runningRef.current && phaseRef.current === "ready";
      const tracker = handScanTrackerRef.current;
      const captures = tracker.update(corners, canCapture);
      setHoldStillProgress(
        captures ? 1 : canCapture ? tracker.holdStillProgress() : 0,
      );
      if (captures) {
        if (liveFrame && latestRef.current.capturesVideoFrames) {
          liveFrame.retain();
          stillLiveFrameRef.current?.image.dispose();
          stillLiveFrameRef.current = liveFrame;
        }
        void runCapture();
        return "normal";
      }
      return canCapture && tracker.isWaitingForStillCard() ? "fast" : "normal";
    },
    [runCapture, trackHandScannedCard],
  );

  const setHandScan = useCallback((value: boolean) => {
    setHandScanState(value);
    writeKv(HAND_SCAN_KEY, value ? "true" : "false");
  }, []);

  const setHandScanBins = useCallback((value: boolean) => {
    setHandScanBinsState(value);
    writeKv(HAND_SCAN_BINS_KEY, value ? "true" : null);
  }, []);

  return {
    phase,
    pauseReason,
    pauseDetail,
    pauseBinNumbers,
    feed,
    sessionCount,
    modelError,
    modelDownloadPercent,
    retryModelLoad: loadModels,
    isRunning,
    canStart,
    start,
    pause: pauseByUser,
    resume: start,
    tryScanAgain,
    emergencyStop,
    resetAfterEmergencyStop,
    scanOnce,
    feedOnce,
    autoFeed,
    setAutoFeed,
    leds: leds.toggle,
    allowDuplicates,
    setAllowDuplicates,
    handScan,
    setHandScan,
    handScanBins,
    setHandScanBins,
    handScanActive,
    tracksHandScannedCards: handScanActive && latest.tracksHandScannedCards,
    scansIntoPile,
    hasBinPreset: !!set,
    binSet: set,
    orderSortProgress,
    sortsCards,
    trackLiveCorners,
    forcedFoilType,
    setForcedFoilType,
    forcedSetCodes,
    setForcedSetCodes,
    scanCondition,
    scanCardmarketCondition,
    setScanCondition,
    controlCardNotice,
    retainedSettingsNotice,
    resetScanSettings,
    fullBinNumbers,
    markFullBinsEmpty,
    emptyBinsInSession,
    binsHoldingCards,
    binFillLevels,
    binConfigs: configs,
    removal,
    holdStillProgress,
    heldHandScanRepeat,
    addHeldHandScanRepeat,
    updateFeedEntry,
  };
}
