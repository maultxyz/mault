import { measureScanTiming, type ScanTiming, MARKABLE_SCAN_SAVE_STATES } from "@magic-vault/shared";
import { refreshBillingAfterScan } from "@/features/billing/lib/billing-scan-refresh";
import { SCAN_RATE_WINDOW_MS } from "@/lib/constants/scanner";
import {
  type BinConfig,
  type BinContentCard,
  type CardCondition,
  type CardmarketCondition,
  DEFAULT_CARD_CONDITION,
  type BinRoute,
  type EmptyBinOptions,
  type MatchedScanDetails,
  type MatchedScanPlan,
  type MatchedScanPlanInput,
  type PlayingCard,
  type PlayingCardWithDistance,
  type ScanVectorizeSource,
  type ScannedCard,
  type GroupedScannedCard,
  type UnmatchedCard,
  type UnmatchedCardsPage,
  type UnmatchedScanDetails,
  type UnmatchedScanPlan,
  type AutoAssignTarget,
  type ScanRoutingContext,
  type CorrectedScanBinTarget,
  resolveCorrectedScanBin,
  canCorrectionChangeBin,
  correctedScanFoilType,
  releasedPickListNameAfterCorrection,
  applyAutoAssignTarget,
  routeForBin,
  applyPickListFound,
  type PickListCard,
  isPickListComplete,
  isPickListBin,
  reservePickListBins,
  isFirmwareFeatureSupported,
  isRulesMode,
  earlyRouteBinOf,
  prepareMatchedScanPlan,
  prepareUnmatchedScanPlan,
  scanCompletionPauseReason,
  runScanDisposition,
  getCatchAllBin,
  getChaosBins,
  getRepackPackBins,
  tracksBinCopies,
  getOrderSortProgress,
  isOrderSortMode,
  tracksScanBinContents,
  CollectionCopyCounter,
  changesCollectionCards,
  SavedBinContentScans,
  type CollectionsChangedEvent,
  usesCollectionCopyRules,
  toRuleCard,
  UNMATCHED_PREVIEW_COUNT,
  withCardTags,
  withRawCardDataForRules,
  type CardTag,
  type LedRuleEvent,
  scanGiftRevealOf,
  scanPanelAlternatives,
  tokenBackReviewPatch,
} from "@magic-vault/shared";

import { billingQueryOptions } from "@/features/billing/api/billing";
import { businessKeys } from "@/features/business/api/business";
import { getCardById } from "@/features/cards/api/card-search";
import { recordSupportPromptScan } from "@/features/billing/lib/support-prompt";
import { createDeferredScanPublication } from "@/features/scanner/lib/deferred-scan-publication";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { announcePolitely } from "@/lib/live-announcer";
import { useFeederConfig } from "@/features/calibration/api/use-feeder-config";
import {
  recordPickListFound,
  setBinPickListInCache,
} from "@/features/bins/api/use-pick-list";
import { binsQueryOptions } from "@/features/bins/api/sort-bins";
import { useBinRoutes } from "@/features/calibration/api/use-bin-routes";
import { useDevice } from "@/features/calibration/api/use-device";
import {
  loadBinContents,
  loadCollectionCopyCounts,
  loadUnmatchedCardsPreview,
} from "@/features/collections/api/collection-cards";
import { useScannerStateEnabled } from "@/lib/initial-load-context";
import {
  confirmCollectionCard,
  identifyUnmatchedCard as identifyUnmatchedCardApi,
  loadUnmatchedCards,
  markCollectionCardReviewed,
  recordSortOnlyScan,
  releaseScanLock,
  removeCollectionCard,
  removeCollectionCards,
  moveCollectionCardsToCollection,
  removeUnmatchedCard as removeUnmatchedCardApi,
  clearUnmatchedCards as clearUnmatchedCardsApi,
  setCollectionCardTags,
  setCollectionCardBin,
  setCollectionCardsCondition,
  setCollectionCardLanguage,
  setCollectionCardStamp,
  setCollectionCardsFoilType,
  updateCollectionCard,
} from "@/features/collections/api/collections";
import { useCollections } from "@/features/collections/api/use-collections";
import {
  addScannedCardToCollectionCardCaches,
  findInCardPages,
  findSingleCardInCache,
  invalidateBinCounts,
  invalidateCollectionCards,
  invalidateUnmatchedCards,
  refreshCollectionCardsAfterScanSave,
  refreshUnmatchedCardsAfterScanSave,
  removeFromCardPages,
  updateInCardPages,
} from "@/features/collections/lib/card-page-cache";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import { usePiScanSettings } from "@/features/scanner/api/use-pi-scan-settings";
import { usePersistedScanSettings } from "@/features/scanner/api/use-persisted-scan-settings";
import { useAutoFeed } from "@/features/scanner/api/use-auto-feed";
import { useDeployScanPause } from "@/features/scanner/api/use-deploy-pause";
import { useComputedBinFillLevels } from "@/features/scanner/api/use-computed-bin-fill-levels";
import { useJamToast } from "@/features/scanner/api/use-jam-toast";
import { usePendingScanSaves } from "@/features/scanner/api/use-pending-scan-saves";
import { usePiScanMode } from "@/features/scanner/api/use-pi-scan-mode";
import { useSessionMonitor } from "@/features/scanner/api/use-session-monitor";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import { BinCorrectionDialog } from "@/features/scanner/components/bin-correction-dialog";
import { createSessionScansStore } from "@/features/scanner/lib/session-scans-store";
import { routeCardToBin } from "@/features/scanner/lib/route-card-to-bin";
import { pendingScanCardsStore } from "@/features/cards/lib/pending-scan-cards-store";
import {
  useScanTimer,
  useScanTimerElapsedMs,
} from "@/features/scanner/api/use-scan-timer";
import { showSorterLimitToast } from "@/features/scanner/lib/sorter-limit-toast";
import { useSoundRulePlayer } from "@/features/sounds/api/use-sound-rule-player";
import { useLedRulePlayer } from "@/features/led-rules/api/use-led-rule-player";
import type {
  BinCorrection,
  CardDeletionOptions,
  EarlyRoutedScan,
  LastRoutedBin,
  MatchedScanPlanSource,
  MoveCardsToCollectionInput,
  PendingBinCard,
  JamToastOptions,
  ScannedCardsContextValue,
  SessionStorageBatchStart,
  ScanPlacement,
  ScanCardMark,
  ScannedCardEdits,
  SessionScanEntry,
  SessionScanEntryPatch,
} from "@/lib/interfaces/scanner";
import type { StationAttention } from "@/lib/interfaces/stations";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { generateScanId } from "@/lib/utils";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useAppStreamSource, useCollectionLocks } from "@/lib/app-stream";
import { useIgnoreIrSensors } from "@/features/scanner/lib/ignore-ir-sensors";
import { showScanGiftReveal } from "@/features/scanner/lib/scan-gift-reveal-store";
import { usePriceSource } from "@/hooks/use-price-source";
import { useHandScanBins } from "@/features/scanner/lib/hand-scan";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useYugiohEditionDetection } from "@/features/scanner/api/use-yugioh-edition-detection";
import { COLLECTION_COPY_RULES_FLAG } from "@/lib/constants/bins";
import { SET_COMPLETION_FLAG } from "@/lib/constants/set-completion";

const ScannedCardsContext = createContext<ScannedCardsContextValue | null>(
  null,
);
const ScannedCardEditsContext = createContext<ScannedCardEdits | null>(null);

export function ScannedCardsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation("scanner");
  const toast = useStationToast();
  const notifyEditFailed = useCallback(
    () => toast.error(t("scannedCards.editFailed.title")),
    [t, toast],
  );
  const [unmatchedCards, setUnmatchedCards] = useState<UnmatchedCard[]>([]);
  const [unmatchedCount, setUnmatchedCount] = useState(0);
  const unmatchedRequestRef = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const {
    configs: binConfigs,
    ruleFieldDefinitions: fieldDefinitions,
    selectedSet,
    save: saveBinConfig,
    emptyBin,
    emptyAllBins,
  } = useBinConfigs();
  const [binLimitBin, setBinLimitBin] = useState<BinConfig | null>(null);
  const [fullBins, setFullBinsState] = useState<number[] | null>(null);
  const [fullBinCount, setFullBinCount] = useState(0);
  const lastBinLimitBinRef = useRef<BinConfig | null>(null);
  const lastFullBinsRef = useRef<number[] | null>(null);
  const setFullBins = useCallback((bins: number[] | null) => {
    if (bins) lastFullBinsRef.current = bins;
    setFullBinsState(bins);
    setFullBinCount((count) =>
      bins == null ? 0 : count === 0 ? bins.length : count,
    );
  }, []);
  const { routes: binRoutes } = useBinRoutes();
  const device = useDevice();
  const deviceGuidRef = useRef(device?.guid);
  deviceGuidRef.current = device?.guid;
  const { feederConfig } = useFeederConfig();
  const feedRetryCountRef = useRef(feederConfig.feedRetryCount);
  feedRetryCountRef.current = feederConfig.feedRetryCount;
  const pipelinedFeedRef = useRef(device?.pipelinedFeed ?? true);
  pipelinedFeedRef.current = device?.pipelinedFeed ?? true;
  const overlappingRoutesRef = useRef(false);
  overlappingRoutesRef.current = device?.overlappingRoutes === true;
  const hasCustomFeedSourceRef = useRef<() => boolean>(() => false);
  const isPipelinedFeedEnabled = useCallback(
    () => pipelinedFeedRef.current && !hasCustomFeedSourceRef.current(),
    [],
  );
  const isOverlappingRoutesEnabled = useCallback(
    () => overlappingRoutesRef.current && isPipelinedFeedEnabled(),
    [isPipelinedFeedEnabled],
  );
  const {
    sendRoute,
    sendRequest,
    sendEmergencyStop,
    sendNeutral,
    runAfterRoutes,
    firmwareVersion,
    isConnected,
    isReady,
  } = useSerial();
  const supportsEmergencyStop = isFirmwareFeatureSupported(
    firmwareVersion,
    "emergencyStop",
  );
  const { activeCollection, emptyCollection } = useCollections();
  const soundRulePlayer = useSoundRulePlayer(
    activeCollection?.game?.guid,
    fieldDefinitions,
  );
  const ledRulePlayer = useLedRulePlayer(
    activeCollection?.game?.guid,
    fieldDefinitions,
  );

  const { locks, currentUserId } = useCollectionLocks();
  const appStreamSource = useAppStreamSource();
  const locksRef = useRef(locks);
  const currentUserIdRef = useRef(currentUserId);

  const { activeOrg } = useOrg();
  const activeOrgIdRef = useRef(activeOrg?.id);
  const { saveCard, saveUnmatched } = usePendingScanSaves();
  const { sorterLimitReason, reportStationAttention } = useStations();
  const { station: currentStation } = useStation();
  const sorterLimitReasonRef = useRef(sorterLimitReason);
  sorterLimitReasonRef.current = sorterLimitReason;
  const { source: priceSource, conditionMultipliers } = usePriceSource();
  const orgPricingRef = useRef({ source: priceSource, conditionMultipliers });
  orgPricingRef.current = { source: priceSource, conditionMultipliers };
  const queryClient = useQueryClient();
  const { data: orgSettings } = useQuery(
    orgSettingsQueryOptions(activeOrg?.id),
  );
  const correctionBinPromptRef = useRef(true);
  correctionBinPromptRef.current = orgSettings?.correctionBinPrompt ?? true;
  const isFoilLightingCheckEnabledRef = useRef(false);
  isFoilLightingCheckEnabledRef.current =
    orgSettings?.foilLightingCheckEnabled ?? false;
  const isFoilStarDetectionEnabledRef = useRef(false);
  isFoilStarDetectionEnabledRef.current =
    orgSettings?.foilStarDetectionEnabled ?? false;
  const isYugiohEditionDetectionEnabledRef = useRef(false);
  isYugiohEditionDetectionEnabledRef.current = useYugiohEditionDetection();

  useEffect(() => {
    locksRef.current = locks;
  }, [locks]);
  useEffect(() => {
    currentUserIdRef.current = currentUserId;
  }, [currentUserId]);

  useEffect(() => {
    activeOrgIdRef.current = activeOrg?.id;
  }, [activeOrg?.id]);

  const [sessionStorageBatchStarts, setSessionStorageBatchStarts] = useState<
    SessionStorageBatchStart[]
  >([]);
  const { levels: binFillLevels, countsUpdatedAt } = useComputedBinFillLevels(
    sessionStorageBatchStarts,
  );
  const binFillLevelsRef = useRef(binFillLevels);
  binFillLevelsRef.current = binFillLevels;
  const countsUpdatedAtRef = useRef(countsUpdatedAt);
  countsUpdatedAtRef.current = countsUpdatedAt;
  const rawBinConfigsRef = useRef(binConfigs);
  const pendingBinCardsRef = useRef(new Map<string, PendingBinCard>());
  const countPendingCards = useCallback((binNumber: number) => {
    let count = 0;
    for (const [scanId, pending] of pendingBinCardsRef.current) {
      const emptiedAt = rawBinConfigsRef.current.find(
        (bin) => bin.binNumber === pending.binNumber,
      )?.lastEmptiedAt;
      if (
        (emptiedAt != null && pending.scannedAt <= emptiedAt) ||
        (!pending.unsaved &&
          pending.savedAt != null &&
          pending.savedAt < countsUpdatedAtRef.current)
      ) {
        pendingBinCardsRef.current.delete(scanId);
      } else if (pending.binNumber === binNumber) {
        count++;
      }
    }
    return count;
  }, []);
  const binCapacityLocally = useCallback(
    (binNumber: number) => {
      const level = binFillLevelsRef.current.find(
        (l) => l.binNumber === binNumber,
      );
      const capacity = level?.capacity ?? null;
      const shared = level?.sharedStorage;
      if (capacity == null || shared?.room == null) return capacity;
      const pendingInOtherBins = shared.binNumbers.reduce(
        (sum, other) => sum + countPendingCards(other),
        0,
      );
      return Math.min(capacity, shared.room - pendingInOtherBins);
    },
    [countPendingCards],
  );
  const countCardsLocally = useCallback(
    (binNumber: number) => {
      const level = binFillLevelsRef.current.find(
        (l) => l.binNumber === binNumber,
      );
      return (level?.count ?? 0) + countPendingCards(binNumber);
    },
    [countPendingCards],
  );
  const binRoomLocally = useCallback(
    (binNumber: number) => {
      const capacity = binCapacityLocally(binNumber);
      return capacity == null
        ? Number.POSITIVE_INFINITY
        : capacity - countCardsLocally(binNumber);
    },
    [binCapacityLocally, countCardsLocally],
  );
  const isBinFullLocally = useCallback(
    (binNumber: number) => binRoomLocally(binNumber) <= 0,
    [binRoomLocally],
  );
  const trackPendingBinCard = useCallback(
    (scanId: string, binNumber: number, scannedAt: number, unsaved = false) => {
      pendingBinCardsRef.current.set(scanId, {
        binNumber,
        scannedAt,
        unsaved,
        savedAt: null,
      });
    },
    [],
  );
  const settlePendingBinCard = useCallback((scanId: string) => {
    const pending = pendingBinCardsRef.current.get(scanId);
    if (pending) pending.savedAt = Date.now();
  }, []);
  const forgetPendingBinCard = useCallback((scanId: string) => {
    pendingBinCardsRef.current.delete(scanId);
  }, []);

  const binConfigsRef = useRef(
    isRulesMode(selectedSet) ? reservePickListBins(binConfigs) : binConfigs,
  );
  const binRoutesRef = useRef(binRoutes);
  const fieldDefinitionsRef = useRef(fieldDefinitions);
  const selectedSetRef = useRef(selectedSet);
  const binContentsRef = useRef<BinContentCard[]>([]);
  const savedBinContentScansRef = useRef(new SavedBinContentScans());
  const reloadBinContentsRef = useRef<(changed: CollectionsChangedEvent) => void>(() => {});
  const [orderSortContents, setOrderSortContents] = useState<BinContentCard[]>([]);
  const collectionCopiesRef = useRef<CollectionCopyCounter | null>(null);
  const collectionCopiesGuidRef = useRef<string | undefined>(undefined);
  const isCollectionCopyRulesEnabled = useFeatureFlag(COLLECTION_COPY_RULES_FLAG);
  const isSetCompletionEnabled = useFeatureFlag(SET_COMPLETION_FLAG);
  const [ignoreIrSensors] = useIgnoreIrSensors();
  const [handScanBins] = useHandScanBins();
  const handScanBinsRef = useRef(handScanBins);
  const serialRef = useRef({
    sendRoute,
    sendRequest,
    sendEmergencyStop,
    sendNeutral,
    runAfterRoutes,
    supportsEmergencyStop,
    isConnected,
    isReady,
    ignoreIrSensors,
  });
  const activeCollectionRef = useRef(activeCollection);
  const emptyCollectionRef = useRef(emptyCollection);
  const prevCollectionGuidRef = useRef<string | undefined>(undefined);
  const [scannerRunning, setScannerRunning] = useState(false);
  const [timerResetSignal, setTimerResetSignal] = useState(0);
  const { store: scanTimer, isActive: isTimerActive } = useScanTimer(
    scannerRunning,
    timerResetSignal,
  );
  const [recentScanTimes, setRecentScanTimes] = useState<number[]>([]);
  const [sessionScanCount, setSessionScanCount] = useState(0);
  const [sessionScans] = useState(createSessionScansStore);
  const scanCardMarksAwaitingSaveRef = useRef(new Map<string, ScanCardMark>());
  const applyScanCardMarkRef = useRef<
    (collectionGuid: string, scanId: string, mark: ScanCardMark) => void
  >(() => {});
  const [lastRoutedBin, setLastRoutedBin] = useState<LastRoutedBin | null>(
    null,
  );
  const [binCorrection, setBinCorrection] = useState<BinCorrection | null>(
    null,
  );

  const {
    autoFeed,
    isAutoFeedEnabled,
    setAutoFeed,
    isFeedHalted,
    clearFeedHalt,
    pause,
    pauseForAttention,
    emergencyStop,
    resetAfterEmergencyStop,
    attention: feedAttention,
    triggerAutoFeedAfterRoutedCard,
    registerCardArrivedHook,
    registerFeedSource,
    setPendingCardArrival,
    hasCustomFeedSource,
    routeFeedCoordination,
    feedOneCard,
    registerPauseHook,
    resume,
    registerResumeHook,
  } = useAutoFeed({
    serialRef,
    activeCollectionRef,
    deviceGuidRef,
    feedRetryCountRef,
  });
  hasCustomFeedSourceRef.current = hasCustomFeedSource;
  const showJamToastMessage = useJamToast(resume);
  const showJamToast = useCallback(
    (options: JamToastOptions) => {
      pauseForAttention({ kind: "jam", module: options.module });
      showJamToastMessage(options);
    },
    [pauseForAttention, showJamToastMessage],
  );
  const pauseForRoutingFailure = useCallback(
    () => pauseForAttention({ kind: "routingFailed" }),
    [pauseForAttention],
  );
  const pauseForSorterNotReady = useCallback(() => {
    toast.error(t("scannedCards.sorterNotReady.title"), {
      description: t("scannedCards.sorterNotReady.description"),
    });
    pauseForRoutingFailure();
  }, [toast, t, pauseForRoutingFailure]);
  const [scannerErrorMessage, setScannerErrorMessage] = useState<string | null>(
    null,
  );
  const [scannerErrorRaisedAt, setScannerErrorRaisedAt] = useState(0);
  const reportScannerError = useCallback((message: string | null) => {
    setScannerErrorMessage(message);
    if (message !== null) setScannerErrorRaisedAt(Date.now());
  }, []);
  const attention = useMemo<StationAttention | null>(
    () =>
      feedAttention ??
      (scannerErrorMessage !== null
        ? {
            kind: "scannerError",
            detail: scannerErrorMessage || undefined,
            raisedAt: scannerErrorRaisedAt,
          }
        : null),
    [feedAttention, scannerErrorMessage, scannerErrorRaisedAt],
  );
  useEffect(
    () => reportStationAttention(currentStation.id, attention),
    [reportStationAttention, currentStation.id, attention],
  );
  const { playForEvent: playLedRuleEventLights } = ledRulePlayer;
  const { playForEvent: playRuleEventSound } = soundRulePlayer;
  const playLedRuleEvent = useCallback(
    (event: LedRuleEvent) => {
      playLedRuleEventLights(event);
      playRuleEventSound(event);
    },
    [playLedRuleEventLights, playRuleEventSound],
  );
  useEffect(() => {
    if (!attention) return;
    playLedRuleEvent(attention.kind === "hopperEmpty" ? "hopperEmpty" : "attention");
  }, [attention, playLedRuleEvent]);
  useEffect(
    () => () => reportStationAttention(currentStation.id, null),
    [reportStationAttention, currentStation.id],
  );
  useDeployScanPause(
    scannerRunning && (orgSettings?.pauseScanningOnDeploy ?? true),
    pause,
    resume,
  );

  const resetScanSettingsRef = useRef<() => void>(() => {});
  const persistedScanSettings = usePersistedScanSettings(
    activeCollection,
    resetScanSettingsRef,
  );
  const scanSettingsRef = persistedScanSettings.settingsRef;

  const pickListsActive = isRulesMode(selectedSet);
  useEffect(() => {
    rawBinConfigsRef.current = binConfigs;
    binConfigsRef.current = pickListsActive
      ? reservePickListBins(binConfigs)
      : binConfigs;
  }, [binConfigs, pickListsActive]);

  useEffect(() => {
    binRoutesRef.current = binRoutes;
  }, [binRoutes]);

  useEffect(() => {
    fieldDefinitionsRef.current = fieldDefinitions;
  }, [fieldDefinitions]);

  useEffect(() => {
    selectedSetRef.current = selectedSet;
  }, [selectedSet]);

  useEffect(() => {
    emptyCollectionRef.current = emptyCollection;
  }, [emptyCollection]);

  useEffect(() => {
    serialRef.current = {
      sendRoute,
      sendRequest,
      sendEmergencyStop,
      sendNeutral,
      runAfterRoutes,
      supportsEmergencyStop,
      isConnected,
      isReady,
      ignoreIrSensors,
    };
  }, [
    sendRoute,
    sendRequest,
    sendEmergencyStop,
    sendNeutral,
    runAfterRoutes,
    supportsEmergencyStop,
    isConnected,
    isReady,
    ignoreIrSensors,
  ]);

  useEffect(() => {
    handScanBinsRef.current = handScanBins;
  }, [handScanBins]);

  const storageBatchStartBinsRef = useRef(new Set<number>());

  const endStorageBatch = useCallback(
    (binNumber: number) => {
      storageBatchStartBinsRef.current.add(binNumber);
      const lastEmptiedAt =
        binConfigsRef.current.find((bin) => bin.binNumber === binNumber)
          ?.lastEmptiedAt ?? null;
      const cardIndex = countCardsLocally(binNumber);
      setSessionStorageBatchStarts((starts) => [
        ...starts.filter(
          (start) =>
            start.binNumber !== binNumber ||
            start.lastEmptiedAt === lastEmptiedAt,
        ),
        { binNumber, cardIndex, lastEmptiedAt },
      ]);
    },
    [countCardsLocally],
  );

  const scanRoutingContext = useCallback(
    (): ScanRoutingContext => ({
      binSet: selectedSetRef.current,
      configs:
        serialRef.current.isConnected || handScanBinsRef.current
          ? rawBinConfigsRef.current
          : [],
      fieldDefinitions: fieldDefinitionsRef.current,
      binContents: binContentsRef.current,
      countCardsInBin: countCardsLocally,
      isBinFull: isBinFullLocally,
      binRoom: binRoomLocally,
      createRuleId: () => crypto.randomUUID(),
      startsStorageBatch: (binNumber) =>
        storageBatchStartBinsRef.current.has(binNumber),
      collectionCopies: (card) =>
        collectionCopiesRef.current?.countsWithNewCopy(card) ?? null,
    }),
    [countCardsLocally, isBinFullLocally, binRoomLocally],
  );

  const applyAutoAssign = useCallback(
    (target: AutoAssignTarget) => {
      rawBinConfigsRef.current = applyAutoAssignTarget(
        rawBinConfigsRef.current,
        target,
      );
      binConfigsRef.current = applyAutoAssignTarget(
        binConfigsRef.current,
        target,
      );
      saveBinConfig({ binNumber: target.binNumber, rules: target.rules });
      return binConfigsRef.current.find(
        (c) => c.binNumber === target.binNumber,
      );
    },
    [saveBinConfig],
  );

  const markPickListFound = useCallback(
    (binNumber: number, card: PickListCard | string, delta: number, persist = true) => {
      const bin = rawBinConfigsRef.current.find(
        (c) => c.binNumber === binNumber && isPickListBin(c),
      );
      if (!bin?.pickList) return;
      const next = applyPickListFound(bin.pickList, card, delta);
      if (!next) return;
      rawBinConfigsRef.current = rawBinConfigsRef.current.map((c) =>
        c.binNumber === binNumber ? { ...c, pickList: next } : c,
      );
      if (persist) void recordPickListFound(queryClient, bin.guid, card, delta);
      else setBinPickListInCache(queryClient, bin.guid, next);
      if (delta > 0 && isPickListComplete(next)) {
        toast.success(t("scannedCards.pickListComplete.title"), {
          description: t("scannedCards.pickListComplete.description", {
            bin: binNumber,
          }),
        });
      }
    },
    [toast, queryClient, t],
  );

  const resolveCorrectedBin = useCallback(
    (
      ruleCard: PlayingCardWithDistance,
      currentBinNumber: number | undefined,
    ): CorrectedScanBinTarget => {
      const target = resolveCorrectedScanBin(ruleCard, currentBinNumber, {
        ...scanRoutingContext(),
        configs: rawBinConfigsRef.current,
        collectionCopies: (card) =>
          collectionCopiesRef.current?.countsFor(card) ?? null,
      });
      return target.autoAssignTarget
        ? { ...target, bin: applyAutoAssign(target.autoAssignTarget) }
        : target;
    },
    [scanRoutingContext, applyAutoAssign],
  );

  const pauseForCompletePacks = useCallback(() => {
    const set = selectedSetRef.current;
    if (!set) return;
    const packBins = getRepackPackBins(binConfigsRef.current, set)
      .map((bin) => bin.binNumber)
      .sort((a, b) => a - b);
    pauseForAttention({ kind: "packsComplete", binNumbers: packBins });
    setFullBins(packBins);
  }, [pauseForAttention, setFullBins]);

  const tracksBinContents = useCallback(
    () =>
      tracksScanBinContents(
        selectedSetRef.current,
        tracksBinCopies(binConfigsRef.current),
      ),
    [],
  );

  const resolveRoute = useCallback(
    (binNumber: number): BinRoute =>
      routeForBin(binNumber, binRoutesRef.current),
    [],
  );

  const piScanSettings = usePiScanSettings({
    collectionGuid: activeCollection?.guid,
    condition: persistedScanSettings.settings.condition,
    cardmarketCondition: persistedScanSettings.settings.cardmarketCondition,
    setCondition: persistedScanSettings.setCondition,
    foilType: persistedScanSettings.settings.foilType,
    preferredSetCodes: persistedScanSettings.settings.preferredSetCodes,
    setFoilType: persistedScanSettings.setFoilType,
    setPreferredSetCodes: persistedScanSettings.setPreferredSetCodes,
  });
  useEffect(() => {
    resetScanSettingsRef.current = () => {
      piScanSettings.setFoilType(null);
      piScanSettings.setPreferredSetCodes([]);
      piScanSettings.setCondition(DEFAULT_CARD_CONDITION);
    };
  });

  const setForceSetCodesAfterCollectionSwitch =
    persistedScanSettings.setPreferredSetCodesAfterCollectionSwitch;

  useEffect(() => {
    const prev = prevCollectionGuidRef.current;
    const next = activeCollection?.guid;
    if (prev !== next) pendingBinCardsRef.current.clear();
    if (prev && prev !== next) {
      releaseScanLock(prev).catch(() => {});
    }
    prevCollectionGuidRef.current = next;
    activeCollectionRef.current = activeCollection;
  }, [activeCollection]);

  useEffect(() => {
    return () => {
      const guid = activeCollectionRef.current?.guid;
      if (guid) releaseScanLock(guid).catch(() => {});
    };
  }, []);

  const showUnmatchedPreview = useCallback(
    async (loadPreview: () => Promise<UnmatchedCardsPage | undefined>) => {
      const request = ++unmatchedRequestRef.current;
      const preview = await loadPreview();
      if (request !== unmatchedRequestRef.current || !preview) return;
      setUnmatchedCards(preview.cards);
      setUnmatchedCount(preview.total);
    },
    [],
  );

  const refreshUnmatched = useCallback(
    (guid: string) =>
      showUnmatchedPreview(() =>
        loadUnmatchedCards(guid, UNMATCHED_PREVIEW_COUNT).then(
          (result) => result.data,
        ),
      ),
    [showUnmatchedPreview],
  );

  const dropUnmatched = useCallback((scanId: string) => {
    setUnmatchedCards((prev) => prev.filter((c) => c.scanId !== scanId));
    setUnmatchedCount((count) => Math.max(0, count - 1));
  }, []);

  const syncUnmatched = useCallback(
    (guid: string) => {
      refreshUnmatched(guid).catch((err) =>
        console.error("Failed to load unmatched cards:", err),
      );
      void invalidateUnmatchedCards(queryClient, guid);
    },
    [refreshUnmatched, queryClient],
  );

  const activeCollectionGuid = activeCollection?.guid;
  const isScannerStateEnabled = useScannerStateEnabled();
  const piHost = usePiScanMode().hostMode;
  const piSession = useSessionMonitor(
    piHost ? activeCollectionGuid : undefined,
  );
  useEffect(() => {
    if (!piHost) return;
    setUnmatchedCards(piSession.unmatchedCards);
    setUnmatchedCount(piSession.unmatchedCount);
    setIsLoading(piSession.status === "connecting");
  }, [
    piHost,
    piSession.unmatchedCards,
    piSession.unmatchedCount,
    piSession.status,
  ]);

  useEffect(() => {
    if (piHost) return;
    unmatchedRequestRef.current++;
    setUnmatchedCards([]);
    setUnmatchedCount(0);
    if (!activeCollectionGuid) {
      setIsLoading(false);
      return;
    }
    if (!isScannerStateEnabled) return;

    let cancelled = false;
    setIsLoading(true);

    showUnmatchedPreview(() =>
      loadUnmatchedCardsPreview(queryClient, activeCollectionGuid),
    )
      .catch((err) => {
        if (!cancelled) console.error("Failed to load unmatched cards:", err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeCollectionGuid,
    isScannerStateEnabled,
    showUnmatchedPreview,
    queryClient,
    piHost,
  ]);

  const needsBinContents = tracksScanBinContents(
    selectedSet,
    tracksBinCopies(binConfigs),
  );
  const binContentsWindowsKey = JSON.stringify(
    binConfigs
      .filter((bin) => !bin.isCatchAll)
      .map((bin) => ({
        binNumber: bin.binNumber,
        lastEmptiedAt: bin.lastEmptiedAt ?? null,
      })),
  );

  useEffect(() => {
    binContentsRef.current = [];
    savedBinContentScansRef.current.forgetAll();
    const guid = activeCollection?.guid;
    if (!guid || !needsBinContents) return;

    let cancelled = false;
    const loadContents = () => {
      const mergeReloaded = savedBinContentScansRef.current.startReload();
      return loadBinContents(guid, JSON.parse(binContentsWindowsKey)).then((contents) => {
        if (cancelled) return;
        binContentsRef.current = mergeReloaded(
          binContentsRef.current,
          contents.map((entry) => ({ ...entry, card: toRuleCard(entry.card, entry) })),
        );
        setOrderSortContents(binContentsRef.current);
      });
    };
    loadContents().catch((err) => {
      if (!cancelled) console.error("Failed to load bin contents:", err);
    });
    reloadBinContentsRef.current = (changed) => {
      if (!changesCollectionCards(changed, guid)) return;
      loadContents().catch((err) => {
        if (!cancelled) console.error("Failed to reload bin contents:", err);
      });
    };
    return () => {
      cancelled = true;
      reloadBinContentsRef.current = () => {};
    };
  }, [activeCollection?.guid, needsBinContents, binContentsWindowsKey]);

  useEffect(() => {
    const reloadAfterCollectionChange = (event: Event) =>
      reloadBinContentsRef.current(
        JSON.parse((event as MessageEvent).data) as CollectionsChangedEvent,
      );
    appStreamSource?.addEventListener(
      "collections_changed",
      reloadAfterCollectionChange,
    );
    return () =>
      appStreamSource?.removeEventListener(
        "collections_changed",
        reloadAfterCollectionChange,
      );
  }, [appStreamSource]);

  const needsCollectionCopies =
    (isCollectionCopyRulesEnabled || isSetCompletionEnabled) && usesCollectionCopyRules(binConfigs);

  useEffect(() => {
    const guid = activeCollection?.guid;
    if (!guid || !needsCollectionCopies || collectionCopiesGuidRef.current !== guid)
      collectionCopiesRef.current = null;
    collectionCopiesGuidRef.current = needsCollectionCopies ? guid : undefined;
    if (!guid || !needsCollectionCopies) return;

    const controller = new AbortController();
    const isStillSaving = (scanId: string) => {
      const saveState = sessionScans
        .getSnapshot()
        .find((entry) => entry.scanId === scanId)?.saveState;
      return saveState === "saving" || saveState === "queued";
    };
    const loadCounts = () =>
      loadCollectionCopyCounts(guid, controller.signal)
        .then((counts) => {
          if (controller.signal.aborted) return;
          collectionCopiesRef.current =
            collectionCopiesRef.current?.withFreshCounts(counts, isStillSaving) ??
            new CollectionCopyCounter(counts);
        })
        .catch((err) => {
          if (!controller.signal.aborted)
            console.error("Failed to load collection copy counts:", err);
        });
    void loadCounts();
    const reloadAfterCollectionChange = (event: Event) => {
      const changed = JSON.parse(
        (event as MessageEvent).data,
      ) as CollectionsChangedEvent;
      if (changesCollectionCards(changed, guid)) void loadCounts();
    };
    appStreamSource?.addEventListener(
      "collections_changed",
      reloadAfterCollectionChange,
    );
    return () => {
      controller.abort();
      appStreamSource?.removeEventListener(
        "collections_changed",
        reloadAfterCollectionChange,
      );
    };
  }, [activeCollection?.guid, needsCollectionCopies, appStreamSource, sessionScans]);

  const matchedScanPlanInput = useCallback(
    ({
      collection,
      details,
      ...scan
    }: MatchedScanPlanSource): MatchedScanPlanInput => ({
      ...scan,
      gameKey: collection.game?.key,
      isLightingFoilDetectionEnabled: isFoilLightingCheckEnabledRef.current,
      isFoilStarDetectionEnabled: isFoilStarDetectionEnabledRef.current,
      isYugiohEditionDetectionEnabled: isYugiohEditionDetectionEnabledRef.current,
      sessionFoilType: scanSettingsRef.current.foilType,
      foilDetection: details?.diagnostics.foilDetection,
      fallbackFoilTypes: collection.game?.foilTypes ?? [],
      condition: scanSettingsRef.current.condition,
      cardmarketCondition: scanSettingsRef.current.cardmarketCondition,
      lowConfidenceMatch: details?.lowConfidenceMatch,
      diagnostics: details?.diagnostics,
      deviceGuid: deviceGuidRef.current,
    }),
    [scanSettingsRef],
  );

  const routeCardEarly = useCallback(
    (
      candidates: PlayingCardWithDistance[],
      details: MatchedScanDetails,
      timing?: ScanTiming,
    ): EarlyRoutedScan | null => {
      const collection = activeCollectionRef.current;
      if (
        !collection ||
        isFoilLightingCheckEnabledRef.current
      )
        return null;
      const lock = locksRef.current?.[collection.guid];
      if (lock && lock.userId !== currentUserIdRef.current) return null;
      if (
        !serialRef.current.isConnected ||
        !serialRef.current.isReady ||
        serialRef.current.ignoreIrSensors
      )
        return null;
      const scanId = generateScanId();
      const scannedAt = Date.now();
      const routingContext = scanRoutingContext();
      const bin = earlyRouteBinOf(
        candidates.map((card) =>
          prepareMatchedScanPlan(
            matchedScanPlanInput({
              scanId,
              scannedAt,
              card,
              collection,
              details,
            }),
            routingContext,
          ),
        ),
        isYugiohEditionDetectionEnabledRef.current,
      );
      if (!bin) return null;
      let deferredNextFeed: (() => Promise<void>) | null = null;
      const routing = measureScanTiming(timing, "route", () => routeCardToBin({
        route: resolveRoute(bin.binNumber),
        sendRoute: serialRef.current.sendRoute,
        toast,
        t,
        failedKey: "scannedCards.routingFailed",
        cardName: candidates[0]?.name,
        collectionGuid: collection.guid,
        deviceGuid: deviceGuidRef.current,
        isAutoFeedEnabled,
        isPipelinedFeedEnabled,
        isOverlappingRoutesEnabled,
        pause: pauseForRoutingFailure,
        triggerAutoFeedAfterRoutedCard,
        deferNextFeed: (feedNextCard) => {
          deferredNextFeed = feedNextCard;
        },
        onJam: showJamToast,
        feedCoordination: routeFeedCoordination,
        onRouted: () => timing?.confirmSorted(),
      }));
      return {
        scanId,
        scannedAt,
        collection,
        bin,
        routing,
        feedNextCard: () => {
          const feedNextCard = deferredNextFeed;
          deferredNextFeed = null;
          if (feedNextCard) void feedNextCard();
        },
      };
    },
    [
      routeFeedCoordination,
      toast,
      t,
      scanRoutingContext,
      matchedScanPlanInput,
      resolveRoute,
      isAutoFeedEnabled,
      isPipelinedFeedEnabled,
      isOverlappingRoutesEnabled,
      pauseForRoutingFailure,
      triggerAutoFeedAfterRoutedCard,
      showJamToast,
    ],
  );

  const addCard = useCallback(
    (
      card: PlayingCardWithDistance,
      capturedImageUrl?: string,
      alternativeMatches?: PlayingCardWithDistance[],
      vectorizedOn?: ScanVectorizeSource,
      details?: MatchedScanDetails,
      capturedBackImageUrl?: string,
      earlyRoute?: EarlyRoutedScan,
      timing?: ScanTiming,
    ): ScanPlacement | null => {
      const collection = earlyRoute?.collection ?? activeCollectionRef.current;
      if (!collection) {
        toast.error(t("scannedCards.noCollectionSelected.title"), {
          description: t("scannedCards.noCollectionSelected.description"),
        });
        timing?.finish("stopped");
        return null;
      }

      const lock = earlyRoute ? undefined : locksRef.current?.[collection.guid];
      if (lock && lock.userId !== currentUserIdRef.current) {
        toast.error(t("scannedCards.collectionLocked.title"), {
          description: t("scannedCards.collectionLocked.description"),
        });
        timing?.finish("stopped");
        return null;
      }

      const scanId = earlyRoute?.scanId ?? generateScanId();
      const scannedAt = earlyRoute?.scannedAt ?? Date.now();
      if (timing) Object.assign(timing.metadata, { scanId, matched: true, attempts: details?.diagnostics?.attempts?.length });
      let placement: ScanPlacement | null = null;
      const scanPublication = createDeferredScanPublication();
      let deferredNextFeed: (() => Promise<void>) | null = null;
      const feedNextCardOnce = () => {
        const feedNextCard = deferredNextFeed;
        deferredNextFeed = null;
        if (feedNextCard) void feedNextCard();
      };
      let savingScan: Promise<void> | null = null;
      const saveScan = (decision: MatchedScanPlan) => measureScanTiming(timing, "persist", async () => {
        scanPublication.flush();
        const record = decision.record;
        const matchedBin = decision.bin;
        if (!record) return;
        const orgId = activeOrgIdRef.current;
        const billingQueryKey = orgId
          ? billingQueryOptions(orgId).queryKey
          : undefined;
        if (billingQueryKey) {
          queryClient.setQueryData(billingQueryKey, (old) =>
            old
              ? { ...old, cardsScannedToday: old.cardsScannedToday + 1 }
              : old,
          );
        }
        if (decision.persistence.kind === "cards/sorted") {
          await recordSortOnlyScan(
            collection.guid,
            decision.persistence.record,
            orgId ?? null,
          )
            .then((result) => {
              if (result.success) return;
              pauseForAttention({
                kind: result.sorterLimitReached ? "sorterLimit" : "scanLimit",
              });
              if (result.sorterLimitReached) {
                showSorterLimitToast(toast, t, sorterLimitReasonRef.current);
                return;
              }
              toast.error(t("scannedCards.scanLimitReached.title"), {
                description: t("scannedCards.scanLimitReached.description"),
              });
            })
            .catch((err) =>
              console.error("Failed to record sorted scan:", err),
            )
            .finally(() => {
              settlePendingBinCard(record.scanId);
              if (orgId) refreshBillingAfterScan(queryClient, orgId);
            });
          return;
        }

        let isSaved = false;
        await saveCard(
          {
            orgId: orgId ?? null,
            collectionGuid: collection.guid,
            deviceGuid: deviceGuidRef.current,
            record: decision.persistence.record,
            scannedWithSorter: serialRef.current.isReady,
          },
          {
            onQueued: () =>
              sessionScans.update(record.scanId, { saveState: "queued" }),
          },
        )
          .then((result) => {
            isSaved = result.success;
            sessionScans.update(record.scanId, {
              saveState: result.success ? "saved" : "failed",
            });
            if (result.success) {
              savedBinContentScansRef.current.markSaved(record.scanId);
              const giftReveal = scanGiftRevealOf(
                record,
                orgPricingRef.current,
                collection.guid,
              );
              if (giftReveal) showScanGiftReveal(giftReveal);
              addScannedCardToCollectionCardCaches(
                queryClient,
                collection.guid,
                record,
              );
              const mark = scanCardMarksAwaitingSaveRef.current.get(record.scanId);
              if (mark) {
                sessionScans.update(record.scanId, {
                  condition: record.condition,
                  cardmarketCondition: record.cardmarketCondition,
                  isFoil: record.isFoil,
                  foilType: record.foilType,
                  stamp: record.stamp,
                });
                applyScanCardMarkRef.current(collection.guid, record.scanId, mark);
              }
              return;
            }
            binContentsRef.current = binContentsRef.current.filter(
              (c) => c.scanId !== record.scanId,
            );
            collectionCopiesRef.current?.untrack([record.scanId]);
            if (billingQueryKey) {
              queryClient.setQueryData(billingQueryKey, (old) =>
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
            }
            pauseForAttention({
              kind: result.binLimitReached
                ? "binLimit"
                : result.sorterLimitReached
                  ? "sorterLimit"
                  : result.scanLimitReached
                    ? "scanLimit"
                    : "collectionLocked",
              binNumbers: matchedBin ? [matchedBin.binNumber] : [],
            });
            if (result.binLimitReached) {
              setBinLimitBin(matchedBin ?? null);
              return;
            }
            if (result.sorterLimitReached) {
              showSorterLimitToast(toast, t, sorterLimitReasonRef.current);
              return;
            }
            const key = result.scanLimitReached
              ? "scannedCards.scanLimitReached"
              : "scannedCards.collectionLocked";
            toast.error(t(`${key}.title`), {
              description: t(`${key}.description`),
            });
          })
          .catch((err) => {
            console.error("Failed to persist card:", err);
            sessionScans.update(record.scanId, { saveState: "failed" });
            pauseForAttention({ kind: "saveFailed", detail: card.name });
            toast.error(t("scannedCards.saveFailed.title"), {
              description: t("scannedCards.saveFailed.description", {
                name: card.name,
              }),
              duration: Infinity,
              dismissible: true,
            });
          })
          .finally(() => {
            settlePendingBinCard(record.scanId);
            scanCardMarksAwaitingSaveRef.current.delete(record.scanId);
            refreshCollectionCardsAfterScanSave(queryClient, collection.guid);
            if (decision.pickListUpdate && !isSaved)
              void queryClient.invalidateQueries({
                queryKey: binsQueryOptions.queryKey,
              });
            if (orgId) refreshBillingAfterScan(queryClient, orgId);
          });
      });
      void runScanDisposition({
        timing,
        prepare: () =>
          prepareMatchedScanPlan(
            matchedScanPlanInput({
              scanId,
              scannedAt,
              card,
              collection,
              capturedImageUrl,
              capturedBackImageUrl,
              alternativeMatches,
              vectorizedOn,
              details,
            }),
            scanRoutingContext(),
            earlyRoute?.bin,
          ),
        hold: async (decision) => {
          if (decision.action === "pause") {
            if (decision.reason === "all-packs-complete") {
              pauseForCompletePacks();
              return false;
            }
            pauseForAttention({
              kind:
                decision.reason === "all-chaos-bins-full"
                  ? "binsFull"
                  : "binLimit",
              binNumbers: decision.bin ? [decision.bin.binNumber] : [],
            });
            if (decision.reason === "all-chaos-bins-full") {
              setFullBins(
                getChaosBins(binConfigsRef.current).map((bin) => bin.binNumber),
              );
            } else {
              setBinLimitBin(decision.bin ?? null);
            }
          }
          return false;
        },
        assign: (decision) => {
          if (decision.action !== "route") return;
          setTimeout(() => soundRulePlayer.playForCard(decision.ruleCard), 0);
          ledRulePlayer.playForCard(decision.ruleCard);
          if (decision.autoAssignTarget)
            applyAutoAssign(decision.autoAssignTarget);
          const record = decision.record;
          placement = {
            scanId: record.scanId,
            collectionName: collection.name,
            binNumber: record.binNumber ?? null,
          };
          recordSupportPromptScan();
          scanPublication.defer(() =>
            announcePolitely(
              record.binNumber != null
                ? t("a11y.scanRoutedToBin", {
                    name: card.name,
                    binNumber: record.binNumber,
                  })
                : card.name,
            ),
          );
          if (record.binNumber != null) {
            storageBatchStartBinsRef.current.delete(record.binNumber);
            setLastRoutedBin({
              binNumber: record.binNumber,
              at: record.scannedAt,
            });
          }
          setRecentScanTimes((prev) => [
            ...prev.filter(
              (time) => time > record.scannedAt - SCAN_RATE_WINDOW_MS,
            ),
            record.scannedAt,
          ]);
          setSessionScanCount((count) => count + 1);
          scanPublication.defer(() =>
            sessionScans.add({
              scanId: record.scanId,
              scannedAt: record.scannedAt,
              collectionGuid: collection.guid,
              card: record.card,
              binNumber: record.binNumber,
              capturedImageUrl: record.capturedImageUrl,
              lowConfidence: !!record.lowConfidenceMatch,
              condition: record.condition,
              cardmarketCondition: record.cardmarketCondition,
              isFoil: record.isFoil,
              foilType: record.foilType,
              stamp: record.stamp,
              alternatives: scanPanelAlternatives(
                record.card,
                record.alternativeMatches,
              ),
              saveState:
                decision.persistence.kind === "cards" ? "saving" : "notSaved",
            }),
          );

          if (decision.binContent && tracksBinContents()) {
            binContentsRef.current = [
              decision.binContent,
              ...binContentsRef.current,
            ];
            const completionPauseReason = scanCompletionPauseReason(
              decision,
              scanRoutingContext(),
            );
            if (completionPauseReason === "all-packs-complete")
              pauseForCompletePacks();
            else if (completionPauseReason)
              pauseForAttention({
                kind:
                  completionPauseReason === "order-sort-all-copies-scanned"
                    ? "orderSortExtraCopy"
                    : "orderSortNotOnList",
                detail: card.name,
                binNumbers: record.binNumber != null ? [record.binNumber] : [],
              });
            if (isOrderSortMode(selectedSetRef.current))
              setOrderSortContents(binContentsRef.current);
          }

          if (record.binNumber != null) {
            trackPendingBinCard(
              record.scanId,
              record.binNumber,
              record.scannedAt,
              decision.persistence.kind === "cards/sorted",
            );
          }
          if (decision.persistence.kind === "cards") {
            collectionCopiesRef.current?.track(record.scanId, record.card);
            const pendingCard = {
              scanId: record.scanId,
              collectionGuid: collection.guid,
              card: decision.persistence.record.card,
              finish: {
                isFoil: record.isFoil,
                foilType: record.foilType,
                stamp: record.stamp,
              },
              condition: record.condition,
            };
            scanPublication.defer(() => pendingScanCardsStore.add(pendingCard));
          }
        },
        pick: (decision) => {
          if (decision.action !== "route") return;
          const update = decision.pickListUpdate;
          if (update)
            markPickListFound(
              update.binNumber,
              update,
              update.delta,
              decision.persistence.kind === "cards/sorted",
            );
        },
        route: async (decision) => {
          const matchedBin = decision.bin;
          if (matchedBin && timing) timing.metadata.binNumber = matchedBin.binNumber;
          const undoUnroutedScan = () => {
            scanPublication.flush();
            sessionScans.update(scanId, { saveState: "notSaved" });
            binContentsRef.current = binContentsRef.current.filter(
              (c) => c.scanId !== scanId,
            );
            collectionCopiesRef.current?.untrack([scanId]);
            forgetPendingBinCard(scanId);
            pendingScanCardsStore.remove(scanId);
            const update = decision.pickListUpdate;
            if (update)
              markPickListFound(
                update.binNumber,
                update,
                -update.delta,
                decision.persistence.kind === "cards/sorted",
              );
          };

          if (earlyRoute) {
            if (await earlyRoute.routing) savingScan = saveScan(decision);
            else undoUnroutedScan();
            earlyRoute.feedNextCard();
            return;
          }
          if (
            !matchedBin ||
            !serialRef.current.isConnected ||
            serialRef.current.ignoreIrSensors ||
            (!serialRef.current.isReady && handScanBinsRef.current)
          ) {
            savingScan = saveScan(decision);
            return;
          }
          if (!serialRef.current.isReady) {
            pauseForSorterNotReady();
            undoUnroutedScan();
            return;
          }
          const routed = await routeCardToBin({
            route: resolveRoute(matchedBin.binNumber),
            sendRoute: serialRef.current.sendRoute,
            toast,
            t,
            failedKey: "scannedCards.routingFailed",
            cardName: card.name,
            collectionGuid: collection.guid,
            deviceGuid: deviceGuidRef.current,
            isAutoFeedEnabled,
            isPipelinedFeedEnabled,
            isOverlappingRoutesEnabled,
            pause: pauseForRoutingFailure,
            triggerAutoFeedAfterRoutedCard,
            deferNextFeed: (feedNextCard) => {
              deferredNextFeed = feedNextCard;
            },
            onJam: showJamToast,
            feedCoordination: routeFeedCoordination,
            onRouted: () => timing?.confirmSorted(),
          });
          if (routed) savingScan = saveScan(decision);
          else undoUnroutedScan();
          feedNextCardOnce();
        },
        persist: async () => {
          await savingScan;
        },
        complete: () => {},
      }).then(
        (result) => timing?.finish(result === "complete" ? "matched" : "stopped"),
        (error: unknown) => { timing?.finish("failed"); console.error("Scan disposition failed:", error); },
      );
      return placement;
    },
    [
      routeFeedCoordination,
      sessionScans,
      toast,
      t,
      scanRoutingContext,
      matchedScanPlanInput,
      applyAutoAssign,
      markPickListFound,
      queryClient,
      resolveRoute,
      tracksBinContents,
      isAutoFeedEnabled,
      isPipelinedFeedEnabled,
      isOverlappingRoutesEnabled,
      pauseForRoutingFailure,
      pauseForSorterNotReady,
      pauseForAttention,
      triggerAutoFeedAfterRoutedCard,
      showJamToast,
      ledRulePlayer,
      trackPendingBinCard,
      settlePendingBinCard,
      forgetPendingBinCard,
      soundRulePlayer,
      setFullBins,
      pauseForCompletePacks,
      saveCard,
    ],
  );

  const resolveBinLimit = useCallback(
    async (options: EmptyBinOptions): Promise<boolean> => {
      const bin = binLimitBin;
      if (!bin) return true;
      const emptied = await emptyBin(bin.binNumber, options).catch((err) => {
        console.error("Failed to mark bin as emptied:", err);
        return false;
      });
      if (emptied) setBinLimitBin(null);
      return emptied;
    },
    [binLimitBin, emptyBin],
  );

  const dismissBinLimit = useCallback(() => setBinLimitBin(null), []);

  useEffect(() => {
    if (binLimitBin) lastBinLimitBinRef.current = binLimitBin;
  }, [binLimitBin]);

  const reopenAttention = useCallback(() => {
    if (!attention) return;
    if (attention.kind === "jam" && attention.module != null) {
      showJamToastMessage({ module: attention.module });
      return;
    }
    if (attention.kind === "binLimit") {
      const [binNumber] = attention.binNumbers ?? [];
      const bin =
        binConfigsRef.current.find(
          (config) => config.binNumber === binNumber,
        ) ?? lastBinLimitBinRef.current;
      if (bin) setBinLimitBin(bin);
      return;
    }
    if (attention.kind === "binsFull" || attention.kind === "packsComplete") {
      const bins = lastFullBinsRef.current ?? attention.binNumbers ?? null;
      if (bins?.length) setFullBins(bins);
    }
  }, [attention, setFullBins, showJamToastMessage]);

  const emptyNextFullBin = useCallback(
    async (options: EmptyBinOptions): Promise<boolean> => {
      const [binNumber, ...rest] = fullBins ?? [];
      if (binNumber == null) return true;
      if (!(await emptyBin(binNumber, options))) return false;
      setFullBins(rest.length > 0 ? rest : null);
      return rest.length === 0;
    },
    [fullBins, emptyBin, setFullBins],
  );

  const emptyAllFullBins = useCallback(async (): Promise<boolean> => {
    if (!fullBins?.length) return true;
    if (!(await emptyAllBins(fullBins))) return false;
    setFullBins(null);
    return true;
  }, [fullBins, emptyAllBins, setFullBins]);

  const dismissFullBins = useCallback(() => setFullBins(null), [setFullBins]);

  const routeToBin = useCallback(
    (
      binNumber: number,
      failedKey: string,
      cardName?: string,
      deferNextFeed?: (feedNextCard: () => Promise<void>) => void,
      timing?: ScanTiming,
    ) => {
      if (
        !serialRef.current.isConnected ||
        serialRef.current.ignoreIrSensors ||
        (!serialRef.current.isReady && handScanBinsRef.current)
      ) {
        return true;
      }
      if (!serialRef.current.isReady) {
        pauseForSorterNotReady();
        return false;
      }
      return routeCardToBin({
        route: resolveRoute(binNumber),
        sendRoute: serialRef.current.sendRoute,
        toast,
        t,
        failedKey,
        cardName,
        collectionGuid: activeCollectionRef.current?.guid,
        deviceGuid: deviceGuidRef.current,
        isAutoFeedEnabled,
        isPipelinedFeedEnabled,
        isOverlappingRoutesEnabled,
        pause: pauseForRoutingFailure,
        triggerAutoFeedAfterRoutedCard,
        deferNextFeed,
        onJam: showJamToast,
        feedCoordination: routeFeedCoordination,
        onRouted: () => timing?.confirmSorted(),
      });
    },
    [
      routeFeedCoordination,
      toast,
      t,
      resolveRoute,
      isAutoFeedEnabled,
      isPipelinedFeedEnabled,
      isOverlappingRoutesEnabled,
      pauseForRoutingFailure,
      pauseForSorterNotReady,
      triggerAutoFeedAfterRoutedCard,
      showJamToast,
    ],
  );

  const sendCatchAllBin = useCallback(() => {
    const catchAll = getCatchAllBin(binConfigsRef.current);
    if (catchAll) {
      routeToBin(catchAll.binNumber, "scannedCards.routingFailedCatchAll");
    }
  }, [routeToBin]);

  const sendCardToBin = useCallback(
    (binNumber: number, cardName: string) =>
      routeToBin(binNumber, "scannedCards.routingFailed", cardName),
    [routeToBin],
  );

  const addUnmatchedCard = useCallback(
    (
      capturedImageUrl?: string,
      vectorizedOn?: ScanVectorizeSource,
      details?: UnmatchedScanDetails,
      capturedBackImageUrl?: string,
      timing?: ScanTiming,
    ): ScanPlacement | null => {
      const collection = activeCollectionRef.current;
      if (!collection) {
        sendCatchAllBin();
        timing?.finish("stopped");
        return null;
      }

      let placement: ScanPlacement | null = null;
      const scanId = generateScanId();
      const scannedAt = Date.now();
      if (timing) Object.assign(timing.metadata, { scanId, matched: false, attempts: details?.diagnostics?.attempts?.length });
      const scanPublication = createDeferredScanPublication();
      let deferredNextFeed: (() => Promise<void>) | null = null;
      const feedNextCardOnce = () => {
        const feedNextCard = deferredNextFeed;
        deferredNextFeed = null;
        if (feedNextCard) void feedNextCard();
      };
      let savingScan: Promise<void> | null = null;
      const saveScan = (plan: UnmatchedScanPlan) => measureScanTiming(timing, "persist", async () => {
        scanPublication.flush();
        if (plan.persistence.kind === "none") return;
        const record = plan.record;
        const catchAll = plan.bin;
        const dropRecord = () => {
          dropUnmatched(record.scanId);
          syncUnmatched(collection.guid);
        };
        await saveUnmatched(
          {
            orgId: activeOrgIdRef.current ?? null,
            collectionGuid: collection.guid,
            deviceGuid: deviceGuidRef.current,
            record: plan.persistence.record,
          },
          {
            onQueued: () =>
              sessionScans.update(record.scanId, { saveState: "queued" }),
          },
        )
          .then((result) => {
            sessionScans.update(record.scanId, {
              saveState: result.success ? "saved" : "failed",
            });
            if (result.success) return;
            dropRecord();
            pauseForAttention({
              kind: result.binLimitReached ? "binLimit" : "saveFailed",
              binNumbers: catchAll ? [catchAll.binNumber] : [],
            });
            if (result.binLimitReached) setBinLimitBin(catchAll ?? null);
          })
          .catch((err) => {
            console.error("Failed to persist unmatched card:", err);
            sessionScans.update(record.scanId, { saveState: "failed" });
            dropRecord();
            pauseForAttention({ kind: "saveFailed" });
            toast.error(t("scannedCards.saveFailedUnmatched.title"), {
              description: t("scannedCards.saveFailedUnmatched.description"),
              duration: Infinity,
              dismissible: true,
            });
          })
          .finally(() => {
            settlePendingBinCard(record.scanId);
            refreshUnmatchedCardsAfterScanSave(queryClient, collection.guid);
          });
      });
      void runScanDisposition({
        timing,
        prepare: () =>
          prepareUnmatchedScanPlan(
            {
              scanId,
              scannedAt,
              capturedImageUrl,
              capturedBackImageUrl,
              vectorizedOn,
              diagnostics: details?.diagnostics,
              embedding: details?.embedding,
            },
            scanRoutingContext(),
          ),
        hold: async (plan) => {
          pauseForAttention({
            kind: "binLimit",
            binNumbers: plan.bin ? [plan.bin.binNumber] : [],
          });
          setBinLimitBin(plan.bin ?? null);
          return false;
        },
        assign: (plan) => {
          const record = plan.record;
          placement = {
            scanId: record.scanId,
            collectionName: collection.name,
            binNumber: record.binNumber ?? null,
          };
          scanPublication.defer(() =>
            sessionScans.add({
              scanId: record.scanId,
              scannedAt: record.scannedAt,
              collectionGuid: collection.guid,
              card: null,
              binNumber: record.binNumber,
              capturedImageUrl: record.capturedImageUrl,
              lowConfidence: false,
              alternatives: [],
              saveState: plan.persistence.kind === "none" ? "notSaved" : "saving",
            }),
          );
          if (record.binNumber != null) {
            storageBatchStartBinsRef.current.delete(record.binNumber);
            setLastRoutedBin({
              binNumber: record.binNumber,
              at: record.scannedAt,
            });
          }
          if (record.binNumber != null) {
            trackPendingBinCard(
              record.scanId,
              record.binNumber,
              record.scannedAt,
              plan.persistence.kind === "none",
            );
          }
          if (plan.persistence.kind === "none") return;
          setUnmatchedCards((prev) =>
            [record, ...prev].slice(0, UNMATCHED_PREVIEW_COUNT),
          );
          setUnmatchedCount((count) => count + 1);
        },
        pick: () => {},
        route: async (plan) => {
          if (plan.bin && timing) timing.metadata.binNumber = plan.bin.binNumber;
          ledRulePlayer.playForEvent("noMatch");
          soundRulePlayer.playForEvent("noMatch");
          const routed =
            !plan.bin ||
            (await routeToBin(
              plan.bin.binNumber,
              "scannedCards.routingFailedCatchAll",
              undefined,
              (feedNextCard) => {
                deferredNextFeed = feedNextCard;
              },
              timing,
            ));
          if (routed) {
            savingScan = saveScan(plan);
          } else {
            scanPublication.flush();
            sessionScans.update(scanId, { saveState: "notSaved" });
            forgetPendingBinCard(scanId);
            if (plan.persistence.kind !== "none") {
              dropUnmatched(scanId);
              syncUnmatched(collection.guid);
            }
          }
          feedNextCardOnce();
        },
        persist: async () => {
          await savingScan;
        },
        complete: () => {},
      }).then(
        (result) => timing?.finish(result === "complete" ? "unmatched" : "stopped"),
        (error: unknown) => { timing?.finish("failed"); console.error("Scan disposition failed:", error); },
      );
      return placement;
    },
    [
      sessionScans,
      toast,
      sendCatchAllBin,
      pauseForAttention,
      scanRoutingContext,
      routeToBin,
      t,
      saveUnmatched,
      dropUnmatched,
      syncUnmatched,
      trackPendingBinCard,
      settlePendingBinCard,
      forgetPendingBinCard,
      queryClient,
      ledRulePlayer,
      soundRulePlayer,
    ],
  );

  const removeUnmatchedCard = useCallback(
    async (scanId: string) => {
      const collection = activeCollectionRef.current;
      dropUnmatched(scanId);
      if (!collection) return false;
      try {
        const result = await removeUnmatchedCardApi(collection.guid, scanId);
        return result.success;
      } catch (err) {
        console.error("Failed to remove unmatched card:", err);
        return false;
      } finally {
        syncUnmatched(collection.guid);
        void invalidateBinCounts(queryClient, collection.guid);
      }
    },
    [dropUnmatched, syncUnmatched, queryClient],
  );

  const removeAllUnmatchedCards = useCallback(async () => {
    const collection = activeCollectionRef.current;
    if (!collection) return false;
    try {
      const result = await clearUnmatchedCardsApi(collection.guid);
      if (result.success) {
        setUnmatchedCards([]);
        setUnmatchedCount(0);
      }
      return result.success;
    } catch (err) {
      console.error("Failed to remove unmatched cards:", err);
      return false;
    } finally {
      syncUnmatched(collection.guid);
      void invalidateBinCounts(queryClient, collection.guid);
    }
  }, [syncUnmatched, queryClient]);

  const identifyUnmatchedCard = useCallback(
    async (scanId: string, card: PlayingCard) => {
      const collection = activeCollectionRef.current;
      if (!collection) return false;
      try {
        const result = await identifyUnmatchedCardApi(collection.guid, scanId, {
          card,
        });
        if (!result.success || !result.data) return false;
        const added = result.data;
        collectionCopiesRef.current?.track(scanId, added.card);
        dropUnmatched(scanId);
        syncUnmatched(collection.guid);
        if (added.binNumber != null && !added.isBinEmptied) {
          binContentsRef.current = [
            ...binContentsRef.current,
            {
              scanId,
              binNumber: added.binNumber,
              scannedAt: added.scannedAt,
              card: added.card,
              isFoil: added.isFoil,
              foilType: added.foilType,
              stamp: added.stamp,
            },
          ];
        }
        void invalidateCollectionCards(queryClient, collection.guid);
        if (
          !correctionBinPromptRef.current ||
          !canCorrectionChangeBin(added, selectedSetRef.current)
        )
          return true;
        const target = resolveCorrectedBin(
          toRuleCard(
            { ...card, distance: 0, confidence: 1 },
            { isFoil: added.isFoil, foilType: added.foilType, stamp: added.stamp },
          ),
          added.binNumber,
        );
        setBinCorrection({
          id: generateScanId(),
          scanId,
          cardName: card.name,
          currentBin: added.binNumber,
          targetBin: target.bin?.binNumber,
          pickListName: target.pickListName,
        });
        return true;
      } catch (err) {
        console.error("Failed to identify unmatched card:", err);
        return false;
      }
    },
    [resolveCorrectedBin, queryClient, dropUnmatched, syncUnmatched],
  );

  const promptAddedCardBin = useCallback(
    (collectionGuid: string, added: ScannedCard) => {
      if (activeCollectionRef.current?.guid !== collectionGuid) return false;
      collectionCopiesRef.current?.track(added.scanId, added.card);
      const target = resolveCorrectedBin(
        toRuleCard(added.card, {
          isFoil: added.isFoil,
          foilType: added.foilType,
          stamp: added.stamp,
        }),
        undefined,
      );
      setBinCorrection({
        id: generateScanId(),
        scanId: added.scanId,
        cardName: added.card.name,
        targetBin: target.bin?.binNumber,
        pickListName: target.pickListName,
        addedCard: added,
      });
      return true;
    },
    [resolveCorrectedBin],
  );

  const removeCards = useCallback(
    (scanIds: string[]) => {
      const collection = activeCollectionRef.current;
      if (!collection) return Promise.resolve(false);
      const idSet = new Set(scanIds);
      binContentsRef.current = binContentsRef.current.filter(
        (c) => !idSet.has(c.scanId),
      );
      collectionCopiesRef.current?.untrack(scanIds);
      removeFromCardPages(queryClient, collection.guid, idSet);
      const request =
        scanIds.length === 1
          ? removeCollectionCard(collection.guid, scanIds[0])
          : removeCollectionCards(collection.guid, scanIds);
      return request
        .then((result) => result.success)
        .catch((err) => {
          console.error("Failed to remove cards:", err);
          return false;
        })
        .finally(
          () => void invalidateCollectionCards(queryClient, collection.guid),
        );
    },
    [queryClient],
  );

  const moveCardsToCollection = useCallback(
    ({
      sourceCollectionGuid,
      targetCollectionGuid,
      scanIds,
    }: MoveCardsToCollectionInput) => {
      const idSet = new Set(scanIds);
      return moveCollectionCardsToCollection(
        sourceCollectionGuid,
        scanIds,
        targetCollectionGuid,
      )
        .then((result) => {
          if (!result.success || !result.data) return null;
          if (activeCollectionRef.current?.guid === sourceCollectionGuid) {
            binContentsRef.current = binContentsRef.current.filter(
              (c) => !idSet.has(c.scanId),
            );
            collectionCopiesRef.current?.untrack(scanIds);
          }
          removeFromCardPages(queryClient, sourceCollectionGuid, idSet);
          return result.data.moved;
        })
        .catch((err) => {
          console.error("Failed to move cards:", err);
          return null;
        })
        .finally(() => {
          void invalidateCollectionCards(queryClient, sourceCollectionGuid);
          void invalidateCollectionCards(queryClient, targetCollectionGuid);
          void queryClient.invalidateQueries({ queryKey: ["collections"] });
        });
    },
    [queryClient],
  );

  const removeCard = useCallback(
    (scanId: string) => removeCards([scanId]),
    [removeCards],
  );

  const patchSessionScans = useCallback(
    (scanIds: string[], patch: SessionScanEntryPatch | ((entry: SessionScanEntry) => SessionScanEntryPatch)) => {
      const scanIdSet = new Set(scanIds);
      const previous = sessionScans
        .getSnapshot()
        .filter((entry) => scanIdSet.has(entry.scanId));
      const restores = previous.map((entry) => {
        const applied = typeof patch === "function" ? patch(entry) : patch;
        sessionScans.update(entry.scanId, applied);
        const restore = Object.fromEntries(
          Object.keys(applied).map((key) => [key, entry[key as keyof SessionScanEntryPatch]]),
        ) as SessionScanEntryPatch;
        return { scanId: entry.scanId, restore };
      });
      return () => {
        for (const { scanId, restore } of restores) sessionScans.update(scanId, restore);
      };
    },
    [sessionScans],
  );

  const deleteCards = useCallback(
    (
      scanIds: string[],
      collectionGuid?: string,
      options?: CardDeletionOptions,
    ) => {
      const activeCollection = activeCollectionRef.current;
      const collection = collectionGuid
        ? { guid: collectionGuid }
        : activeCollection;
      if (!collection || scanIds.length === 0) return;
      const isActiveCollection = collection.guid === activeCollection?.guid;
      const idSet = new Set(scanIds);
      const removedEntries = isActiveCollection
        ? binContentsRef.current.filter((c) => idSet.has(c.scanId))
        : [];
      const untrackedCopies = isActiveCollection
        ? (collectionCopiesRef.current?.untrack(scanIds) ?? [])
        : [];
      if (isActiveCollection) {
        binContentsRef.current = binContentsRef.current.filter(
          (c) => !idSet.has(c.scanId),
        );
      }
      removeFromCardPages(queryClient, collection.guid, idSet, { refillsFromNextPage: true });
      patchSessionScans(scanIds, { saveState: "removed" });
      options?.onHidden?.();
      const count = scanIds.length;
      const deletion = (
        count === 1
          ? removeCollectionCard(collection.guid, scanIds[0])
          : removeCollectionCards(collection.guid, scanIds)
      ).then((result) => {
        if (!result.success) throw new Error("Failed to delete cards");
      });
      toast.promise(deletion, {
        loading: t("scannedCards.removed.removing", { count }),
        success: options?.message ?? t("scannedCards.removed.title", { count }),
        error: t("scannedCards.editFailed.title"),
      });
      deletion
        .catch((err) => {
          console.error("Failed to delete cards:", err);
          if (isActiveCollection) {
            binContentsRef.current = [...binContentsRef.current, ...removedEntries];
            for (const [untrackedScanId, untrackedCard] of untrackedCopies)
              collectionCopiesRef.current?.track(untrackedScanId, untrackedCard);
          }
          patchSessionScans(scanIds, { saveState: "saved" });
          options?.onRestored?.();
        })
        .finally(() => void invalidateCollectionCards(queryClient, collection.guid));
    },
    [queryClient, t, toast, patchSessionScans],
  );

  const correctCard = useCallback(
    (scanId: string, card: PlayingCard) => {
      const collection = activeCollectionRef.current;
      const corrected: PlayingCardWithDistance = {
        ...card,
        distance: 0,
        confidence: 1,
      };
      const cachedScan = collection
        ? findSingleCardInCache(queryClient, collection.guid, scanId)
        : undefined;
      const sessionScan = sessionScans
        .getSnapshot()
        .find((entry) => entry.scanId === scanId);
      const sessionScanBin = rawBinConfigsRef.current.find(
        (bin) => bin.binNumber === sessionScan?.binNumber,
      );
      const placement =
        cachedScan ??
        binContentsRef.current.find((entry) => entry.scanId === scanId) ??
        (sessionScan && {
          binNumber: sessionScan.binNumber,
          isBinEmptied:
            (sessionScanBin?.lastEmptiedAt ?? 0) >= sessionScan.scannedAt,
        });
      const scan =
        binContentsRef.current.find((entry) => entry.scanId === scanId) ??
        cachedScan ??
        (collection
          ? findInCardPages(queryClient, collection.guid, scanId)
          : undefined);
      const currentBin = placement?.binNumber;
      const correctedFoilType = correctedScanFoilType(
        corrected,
        { isFoil: scan?.isFoil, foilType: scan?.foilType },
        collection?.game?.key,
      );
      const correctedFinish = {
        isFoil: correctedFoilType !== null,
        foilType: correctedFoilType ?? undefined,
      };
      if (collection) {
        collectionCopiesRef.current?.remove(scanId, scan?.card);
        collectionCopiesRef.current?.track(scanId, corrected);
      }
      const applyCorrectedRuleCard = (ruleSourceCard: PlayingCardWithDistance) => {
        const ruleCard = toRuleCard(ruleSourceCard, correctedFinish);
        binContentsRef.current = binContentsRef.current.map((entry) =>
          entry.scanId === scanId
            ? { ...entry, ...correctedFinish, card: ruleCard }
            : entry,
        );
        if (
          !correctionBinPromptRef.current ||
          !placement ||
          !canCorrectionChangeBin(placement, selectedSetRef.current)
        )
          return;
        const target = resolveCorrectedBin(ruleCard, currentBin);
        setBinCorrection({
          id: generateScanId(),
          scanId,
          cardName: card.name,
          currentBin,
          targetBin: target.bin?.binNumber,
          pickListName: target.pickListName,
          releasedPickListName: releasedPickListNameAfterCorrection(
            scan?.card.name,
            currentBin,
            target,
            rawBinConfigsRef.current,
          ),
        });
      };
      if (!collection) {
        applyCorrectedRuleCard(corrected);
        return;
      }
      void withRawCardDataForRules(corrected, (cardWithoutRawData) =>
        getCardById(
          cardWithoutRawData.id,
          collection.guid,
          cardWithoutRawData.lang,
          cardWithoutRawData.gameKey,
        ).then((result) => (result.success ? (result.data ?? null) : null)),
      )
        .catch((error: unknown) => {
          console.error("Loading the corrected card's game fields failed:", error);
          return corrected;
        })
        .then(applyCorrectedRuleCard);
      updateInCardPages(
        queryClient,
        collection.guid,
        new Set([scanId]),
        (entry) => ({
          ...entry,
          ...correctedFinish,
          card: corrected,
          corrected: true,
          reviewed: true,
          lowConfidenceMatch: false,
        }),
      );
      if (sessionScan?.card) {
        sessionScans.update(scanId, {
          ...correctedFinish,
          card: corrected,
          lowConfidence: false,
          alternatives: scanPanelAlternatives(corrected, [
            sessionScan.card,
            ...sessionScan.alternatives,
          ]),
        });
      }
      updateCollectionCard(collection.guid, scanId, corrected)
        .catch((err) => {
          console.error("Failed to update card:", err);
          notifyEditFailed();
        })
        .finally(
          () => void invalidateCollectionCards(queryClient, collection.guid),
        );
    },
    [resolveCorrectedBin, queryClient, notifyEditFailed, sessionScans],
  );

  const moveCorrectedCard = useCallback(
    ({
      scanId,
      targetBin,
      currentBin,
      pickListName,
      releasedPickListName,
      addedCard,
    }: BinCorrection) => {
      setBinCorrection(null);
      const collection = activeCollectionRef.current;
      if (targetBin == null) return;
      if (releasedPickListName && currentBin != null) {
        markPickListFound(currentBin, releasedPickListName, -1);
      }
      if (pickListName) markPickListFound(targetBin, pickListName, 1);
      binContentsRef.current = addedCard
        ? [
            ...binContentsRef.current,
            {
              scanId,
              binNumber: targetBin,
              scannedAt: addedCard.scannedAt,
              card: addedCard.card,
              isFoil: addedCard.isFoil,
              foilType: addedCard.foilType,
              stamp: addedCard.stamp,
            },
          ]
        : binContentsRef.current.map((entry) =>
            entry.scanId === scanId
              ? { ...entry, binNumber: targetBin }
              : entry,
          );
      if (!collection) return;
      updateInCardPages(
        queryClient,
        collection.guid,
        new Set([scanId]),
        (entry) => ({ ...entry, binNumber: targetBin }),
      );
      setCollectionCardBin(collection.guid, scanId, targetBin)
        .catch((err) => console.error("Failed to move card:", err))
        .finally(
          () => void invalidateCollectionCards(queryClient, collection.guid),
        );
    },
    [queryClient, markPickListFound],
  );

  const dismissBinCorrection = useCallback(() => setBinCorrection(null), []);

  const promptBinAfterScanStateEdit = useCallback(
    (scanId: string) => {
      const collection = activeCollectionRef.current;
      if (!collection || !correctionBinPromptRef.current) return;
      const findScan = () => {
        const pageEntry = findInCardPages(queryClient, collection.guid, scanId);
        if (pageEntry?.scanId === scanId) return pageEntry;
        const binEntry = binContentsRef.current.find((entry) => entry.scanId === scanId);
        return binEntry;
      };
      const scan = findScan();
      if (
        !scan ||
        scan.binNumber == null ||
        !canCorrectionChangeBin(scan, selectedSetRef.current)
      )
        return;
      void withRawCardDataForRules(scan.card, (cardWithoutRawData) =>
        getCardById(
          cardWithoutRawData.id,
          collection.guid,
          cardWithoutRawData.lang,
          cardWithoutRawData.gameKey,
        ).then((result) => (result.success ? (result.data ?? null) : null)),
      )
        .catch((error: unknown) => {
          console.error("Loading the edited card's game fields failed:", error);
          return scan.card;
        })
        .then((ruleSourceCard) => {
          if (activeCollectionRef.current?.guid !== collection.guid) return;
          const editedScan = findScan() ?? scan;
          const currentBin = editedScan.binNumber ?? undefined;
          const ruleCard = toRuleCard(ruleSourceCard, {
            isFoil: editedScan.isFoil,
            foilType: editedScan.foilType,
            stamp: editedScan.stamp,
          });
          const target = resolveCorrectedBin(ruleCard, currentBin);
          setBinCorrection({
            id: generateScanId(),
            scanId,
            cardName: editedScan.card.name,
            currentBin,
            targetBin: target.bin?.binNumber,
            pickListName: target.pickListName,
            releasedPickListName: releasedPickListNameAfterCorrection(
              editedScan.card.name,
              currentBin,
              target,
              rawBinConfigsRef.current,
            ),
          });
        });
    },
    [queryClient, resolveCorrectedBin],
  );

  const editCards = useCallback(
    (
      scanIds: string[],
      applyEdit: (entry: GroupedScannedCard) => GroupedScannedCard,
      sendEdit: (collectionGuid: string) => Promise<unknown>,
      failure: {
        logMessage: string;
        notifiesUser: boolean;
        restoreSessionScans?: () => void;
      },
      changesIntakeOffer = false,
    ) => {
      const collection = activeCollectionRef.current;
      if (!collection) return;
      updateInCardPages(
        queryClient,
        collection.guid,
        new Set(scanIds),
        applyEdit,
      );
      sendEdit(collection.guid)
        .catch((err) => {
          console.error(failure.logMessage, err);
          failure.restoreSessionScans?.();
          if (failure.notifiesUser) notifyEditFailed();
        })
        .finally(() => {
          void invalidateCollectionCards(queryClient, collection.guid);
          if (changesIntakeOffer)
            void queryClient.invalidateQueries({
              queryKey: businessKeys.intakeRoot(),
            });
        });
    },
    [queryClient, notifyEditFailed],
  );

  const confirmCard = useCallback(
    (scanId: string) =>
      editCards(
        [scanId],
        (entry) => ({
          ...entry,
          corrected: true,
          reviewed: true,
          lowConfidenceMatch: false,
        }),
        (collectionGuid) => confirmCollectionCard(collectionGuid, scanId),
        { logMessage: "Failed to confirm card:", notifiesUser: false },
      ),
    [editCards],
  );

  const markCardReviewed = useCallback(
    (scanId: string) =>
      editCards(
        [scanId],
        (entry) => ({ ...entry, reviewed: true, lowConfidenceMatch: false }),
        (collectionGuid) => markCollectionCardReviewed(collectionGuid, scanId),
        { logMessage: "Failed to mark card reviewed:", notifiesUser: false },
      ),
    [editCards],
  );

  const setCardsFoilType = useCallback(
    (scanIds: string[], foilType: string | null) => {
      if (scanIds.length === 0) return;
      const isFoil = foilType != null;
      const scanIdSet = new Set(scanIds);
      binContentsRef.current = binContentsRef.current.map((entry) =>
        scanIdSet.has(entry.scanId)
          ? {
              ...entry,
              isFoil,
              foilType: foilType ?? undefined,
              card: toRuleCard(entry.card, { isFoil, foilType }),
            }
          : entry,
      );
      editCards(
        scanIds,
        (entry) => ({ ...entry, isFoil, foilType: foilType ?? undefined }),
        (collectionGuid) =>
          setCollectionCardsFoilType(collectionGuid, scanIds, foilType),
        {
          logMessage: "Failed to update foil status:",
          notifiesUser: true,
          restoreSessionScans: patchSessionScans(scanIds, {
            isFoil,
            foilType: foilType ?? undefined,
          }),
        },
        true,
      );
    },
    [editCards, patchSessionScans],
  );

  const setCardFoilType = useCallback(
    (scanId: string, foilType: string | null) => {
      setCardsFoilType([scanId], foilType);
      promptBinAfterScanStateEdit(scanId);
    },
    [setCardsFoilType, promptBinAfterScanStateEdit],
  );

  const setCardsCondition = useCallback(
    (scanIds: string[], condition: CardCondition, cardmarketCondition: CardmarketCondition | null = null) => {
      if (scanIds.length === 0) return;
      const fieldsFor = (entry: { condition?: CardCondition | null; cardmarketCondition?: CardmarketCondition }) => ({
        condition,
        cardmarketCondition:
          cardmarketCondition ?? (entry.condition === condition ? entry.cardmarketCondition : undefined),
      });
      editCards(
        scanIds,
        (entry) => ({ ...entry, ...fieldsFor(entry) }),
        (collectionGuid) =>
          setCollectionCardsCondition(collectionGuid, scanIds, condition, cardmarketCondition),
        {
          logMessage: "Failed to update condition:",
          notifiesUser: true,
          restoreSessionScans: patchSessionScans(scanIds, fieldsFor),
        },
        true,
      );
    },
    [editCards, patchSessionScans],
  );

  const setCardCondition = useCallback(
    (scanId: string, condition: CardCondition, cardmarketCondition: CardmarketCondition | null = null) =>
      setCardsCondition([scanId], condition, cardmarketCondition),
    [setCardsCondition],
  );

  applyScanCardMarkRef.current = (collectionGuid, scanId, mark) => {
    if (activeCollectionRef.current?.guid === collectionGuid) {
      if (mark.condition) setCardCondition(scanId, mark.condition, mark.cardmarketCondition ?? null);
      if (mark.foilType !== undefined) setCardFoilType(scanId, mark.foilType);
      return;
    }
    Promise.all([
      mark.condition &&
        setCollectionCardsCondition(collectionGuid, [scanId], mark.condition, mark.cardmarketCondition ?? null),
      mark.foilType !== undefined &&
        setCollectionCardsFoilType(collectionGuid, [scanId], mark.foilType),
    ])
      .catch((err) => {
        console.error("Failed to mark scanned card:", err);
        notifyEditFailed();
      })
      .finally(
        () => void invalidateCollectionCards(queryClient, collectionGuid),
      );
  };

  const markScannedCard = useCallback(
    (scanId: string, mark: ScanCardMark) => {
      const entry = sessionScans
        .getSnapshot()
        .find((scan) => scan.scanId === scanId);
      if (!entry?.card || !entry.collectionGuid) return;
      if (entry.saveState === "saved") {
        applyScanCardMarkRef.current(entry.collectionGuid, scanId, mark);
        return;
      }
      if (!MARKABLE_SCAN_SAVE_STATES.includes(entry.saveState)) return;
      scanCardMarksAwaitingSaveRef.current.set(scanId, {
        ...scanCardMarksAwaitingSaveRef.current.get(scanId),
        ...mark,
      });
      patchSessionScans([scanId], {
        ...(mark.condition && { condition: mark.condition, cardmarketCondition: mark.cardmarketCondition ?? undefined }),
        ...(mark.foilType !== undefined && {
          isFoil: mark.foilType !== null,
          foilType: mark.foilType ?? undefined,
        }),
      });
    },
    [sessionScans, patchSessionScans],
  );

  const setCardStamp = useCallback(
    (scanId: string, stamp: string | null) => {
      editCards(
        [scanId],
        (entry) => ({
          ...entry,
          stamp: stamp ?? undefined,
          ...tokenBackReviewPatch(entry.card, stamp),
        }),
        (collectionGuid) => setCollectionCardStamp(collectionGuid, scanId, stamp),
        {
          logMessage: "Failed to update stamp:",
          notifiesUser: true,
          restoreSessionScans: patchSessionScans([scanId], { stamp: stamp ?? undefined }),
        },
      );
      promptBinAfterScanStateEdit(scanId);
    },
    [editCards, patchSessionScans, promptBinAfterScanStateEdit],
  );

  const setCardLanguage = useCallback(
    (scanId: string, language: string) =>
      editCards(
        [scanId],
        (entry) => ({ ...entry, language }),
        (collectionGuid) =>
          setCollectionCardLanguage(collectionGuid, scanId, language),
        { logMessage: "Failed to update language:", notifiesUser: true },
      ),
    [editCards],
  );

  const setCardsTags = useCallback(
    (scanIds: string[], tags: CardTag[], enabled: boolean) => {
      if (scanIds.length === 0 || tags.length === 0) return;
      editCards(
        scanIds,
        (entry) => withCardTags(entry, tags, enabled),
        (collectionGuid) =>
          setCollectionCardTags(collectionGuid, { scanIds, tags, enabled }),
        { logMessage: "Failed to update card tags:", notifiesUser: true },
      );
    },
    [editCards],
  );

  const resetSessionStats = useCallback(() => {
    setTimerResetSignal((s) => s + 1);
    setRecentScanTimes([]);
    setSessionScanCount(0);
    sessionScans.clear();
  }, [sessionScans]);

  const clearCards = useCallback(() => {
    const collection = activeCollectionRef.current;
    binContentsRef.current = [];
    resetSessionStats();
    if (collection) {
      emptyCollectionRef
        .current(collection.guid)
        .catch((err) => console.error("Failed to clear cards:", err))
        .finally(() => {
          void invalidateCollectionCards(queryClient, collection.guid);
          syncUnmatched(collection.guid);
        });
    }
  }, [queryClient, syncUnmatched, resetSessionStats]);

  const isEmergencyStopped = feedAttention?.kind === "emergencyStopped";
  const forceFoilTypeValue = piScanSettings.foilType;
  const forceSetCodesValue = piScanSettings.preferredSetCodes;
  const scanConditionValue =
    piScanSettings.condition ?? persistedScanSettings.settings.condition;
  const setForceFoilTypeValue = piScanSettings.setFoilType;
  const setForceSetCodesValue = piScanSettings.setPreferredSetCodes;
  const setScanConditionValue = piScanSettings.setCondition;
  const orderSortProgress = useMemo(
    () =>
      isOrderSortMode(selectedSet)
        ? getOrderSortProgress(selectedSet, binConfigs, orderSortContents)
        : null,
    [selectedSet, binConfigs, orderSortContents],
  );

  const contextValue = useMemo<ScannedCardsContextValue>(
    () => ({
        sessionScans,
        orderSortProgress,
        unmatchedCards,
        unmatchedCount,
        isLoading,
        autoFeed,
        forceFoilType: forceFoilTypeValue,
        forceSetCodes: forceSetCodesValue,
        scanCondition: scanConditionValue,
        scanCardmarketCondition: piScanSettings.cardmarketCondition,
        scanTimer,
        isTimerActive,
        recentScanTimes,
        sessionScanCount,
        lastRoutedBin,
        setScannerRunning,
        resetSessionStats,
        setAutoFeed,
        setForceFoilType: setForceFoilTypeValue,
        setForceSetCodes: setForceSetCodesValue,
        setForceSetCodesAfterCollectionSwitch,
        setScanCondition: setScanConditionValue,
        registerCardArrivedHook,
        registerFeedSource,
        setPendingCardArrival,
        feedOneCard,
        registerPauseHook,
        registerResumeHook,
        pause,
        pauseForAttention,
        resume,
        emergencyStop,
        resetAfterEmergencyStop,
        isEmergencyStopped,
        attention,
        reopenAttention,
        reportScannerError,
        playLedRuleEvent,
        isFeedHalted,
        clearFeedHalt,
        showJamToast,
        addCard,
        routeCardEarly,
        addUnmatchedCard,
        removeUnmatchedCard,
        removeAllUnmatchedCards,
        identifyUnmatchedCard,
        promptAddedCardBin,
        sendCatchAllBin,
        sendCardToBin,
        endStorageBatch,
        binLimitReached: binLimitBin,
        resolveBinLimit,
        dismissBinLimit,
        fullBins,
        fullBinCount,
        emptyNextFullBin,
        emptyAllFullBins,
        dismissFullBins,
        countCardsInBin: countCardsLocally,
        removeCard,
        removeCards,
        deleteCards,
        moveCardsToCollection,
        correctCard,
        confirmCard,
        markCardReviewed,
        setCardFoilType,
        setCardsFoilType,
        setCardCondition,
        setCardsCondition,
        markScannedCard,
        setCardLanguage,
        setCardStamp,
        setCardsTags,
        clearCards,
    }),
    [
      sessionScans,
      unmatchedCards,
      unmatchedCount,
      orderSortProgress,
      isLoading,
      autoFeed,
      forceFoilTypeValue,
      forceSetCodesValue,
      scanConditionValue,
      piScanSettings.cardmarketCondition,
      scanTimer,
      isTimerActive,
      recentScanTimes,
      sessionScanCount,
      lastRoutedBin,
      setScannerRunning,
      resetSessionStats,
      setAutoFeed,
      setForceFoilTypeValue,
      setForceSetCodesValue,
      setForceSetCodesAfterCollectionSwitch,
      setScanConditionValue,
      registerCardArrivedHook,
      registerFeedSource,
      setPendingCardArrival,
      feedOneCard,
      registerPauseHook,
      registerResumeHook,
      pause,
      pauseForAttention,
      resume,
      emergencyStop,
      resetAfterEmergencyStop,
      isEmergencyStopped,
      attention,
      reopenAttention,
      reportScannerError,
      playLedRuleEvent,
      isFeedHalted,
      clearFeedHalt,
      showJamToast,
      addCard,
      routeCardEarly,
      addUnmatchedCard,
      removeUnmatchedCard,
      removeAllUnmatchedCards,
      identifyUnmatchedCard,
      promptAddedCardBin,
      sendCatchAllBin,
      sendCardToBin,
      endStorageBatch,
      binLimitBin,
      resolveBinLimit,
      dismissBinLimit,
      fullBins,
      fullBinCount,
      emptyNextFullBin,
      emptyAllFullBins,
      dismissFullBins,
      countCardsLocally,
      removeCard,
      removeCards,
      deleteCards,
      moveCardsToCollection,
      correctCard,
      confirmCard,
      markCardReviewed,
      setCardFoilType,
      setCardsFoilType,
      setCardCondition,
      setCardsCondition,
      markScannedCard,
      setCardLanguage,
      setCardStamp,
      setCardsTags,
      clearCards,
    ],
  );

  const latestCardEditsRef = useRef<ScannedCardEdits>({
    confirmCard,
    setCardsFoilType,
    setCardsCondition,
    setCardsTags,
    deleteCards,
    moveCardsToCollection,
  });
  useLayoutEffect(() => {
    latestCardEditsRef.current = {
      confirmCard,
      setCardsFoilType,
      setCardsCondition,
      setCardsTags,
      deleteCards,
      moveCardsToCollection,
    };
  });
  const [stableCardEdits] = useState<ScannedCardEdits>(() => ({
    confirmCard: (...args) => latestCardEditsRef.current.confirmCard(...args),
    setCardsFoilType: (...args) => latestCardEditsRef.current.setCardsFoilType(...args),
    setCardsCondition: (...args) => latestCardEditsRef.current.setCardsCondition(...args),
    setCardsTags: (...args) => latestCardEditsRef.current.setCardsTags(...args),
    deleteCards: (...args) => latestCardEditsRef.current.deleteCards(...args),
    moveCardsToCollection: (...args) => latestCardEditsRef.current.moveCardsToCollection(...args),
  }));

  return (
    <ScannedCardsContext value={contextValue}>
      <ScannedCardEditsContext value={stableCardEdits}>
        {children}
        <BinCorrectionDialog
          correction={binCorrection}
          onMoved={moveCorrectedCard}
          onClose={dismissBinCorrection}
        />
      </ScannedCardEditsContext>
    </ScannedCardsContext>
  );
}

export function useScannedCardEdits(): ScannedCardEdits {
  const context = useContext(ScannedCardEditsContext);
  if (!context) {
    throw new Error(
      "useScannedCardEdits must be used within a ScannedCardsProvider",
    );
  }
  return context;
}

export function useScanElapsedMs(isLive = true): number {
  const context = useContext(ScannedCardsContext);
  if (!context) {
    throw new Error(
      "useScanElapsedMs must be used within a ScannedCardsProvider",
    );
  }
  return useScanTimerElapsedMs(context.scanTimer, isLive);
}

export function useIsScanTimerActive(): boolean {
  return useContext(ScannedCardsContext)?.isTimerActive ?? false;
}

export function useScannedCards() {
  const context = useContext(ScannedCardsContext);
  if (!context) {
    throw new Error(
      "useScannedCards must be used within a ScannedCardsProvider",
    );
  }
  return context;
}
