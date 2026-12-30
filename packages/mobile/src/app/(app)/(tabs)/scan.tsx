import { useQuery, useQueryClient } from "@tanstack/react-query";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { router, useIsFocused } from "expo-router";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { TabBottomSafeAreaView } from "@/components/ui/tab-bottom-safe-area-view";
import {
  binSetMode,
  CARD_SEARCH_ALL_LANGUAGES,
  LANGUAGE_LABELS,
  matchLanguageOptionValues,
  matchLanguagesSummary,
  collectionGameLabel,
  DEFAULT_CARD_CONDITION,
  bulkJobLabel,
  bulkJobPercent,
  type IntakeLot,
  listScannerControlActions,
  scanPanelAlternatives,
  sessionFoilTypeForGame,
  summarizeScanSession,
  type PlayingCardWithDistance,
  storesEmptiedBinCards,
  MARKABLE_SCAN_SAVE_STATES,
  OCR_REGIONS_BY_GAME_KEY,
  summarizeBinLevels,
} from "@magic-vault/shared";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useScanMarks } from "@/features/scanner/api/use-scan-marks";
import { useUnmatchedRateWarning } from "@/features/scanner/api/use-unmatched-rate-warning";
import { ScanBinsSheet } from "@/features/scanner/components/scan-bins-sheet";
import {
  Camera,
  type CameraRef,
  useCameraPermission,
} from "react-native-vision-camera";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { CameraSessionChip } from "@/features/scanner/components/camera-session-chip";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast-provider";
import { Screen } from "@/components/ui/screen";
import { cardSetsQueryOptions } from "@/features/cards/api/card-sets";
import { useToggleMatchLanguage } from "@/features/collections/api/use-toggle-match-language";
import { MatchLanguagesSheet } from "@/features/collections/components/match-languages-sheet";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { usePresetPicker } from "@/features/rules/api/use-preset-picker";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { useScannerQrWatcher } from "@/features/scanner/api/use-scanner-qr-watcher";
import { useOpenOrderPick } from "@/features/business/api/use-open-order-pick";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useCanStartBuy } from "@/features/business/api/use-can-start-buy";
import { useCancelIntake } from "@/features/business/api/use-cancel-intake";
import { ScanBuyChip } from "@/features/business/components/scan-buy-chip";
import { ScanBuySheet } from "@/features/business/components/scan-buy-sheet";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { SorterLedToggle } from "@/features/scanner/components/sorter-led-toggle";
import { useScanSession } from "@/features/scanner/api/use-scan-session";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { openCatalogCard } from "@/features/search/lib/open-catalog-card";
import { gameLanguagesQueryOptions, gamesQueryOptions } from "@/features/games/api/games";
import { useScanDestination } from "@/features/scanner/api/use-scan-destination";
import { ScanDestinationSheet } from "@/features/scanner/components/scan-destination-sheet";
import { useScanResultAnnouncements } from "@/features/scanner/api/use-scan-result-announcements";
import { useScanLiveActivity } from "@/features/scanner/api/use-scan-live-activity";
import { useScanStatusAnnouncements } from "@/features/scanner/api/use-scan-status-announcements";
import { CameraTextRow } from "@/features/scanner/components/camera-text-row";
import { CameraNoticeStack } from "@/features/scanner/components/camera-notice-stack";
import { ScanSessionBar } from "@/features/scanner/components/scan-session-bar";
import { ScanTargetSheet } from "@/features/scanner/components/scan-target-sheet";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { CameraTuningPanel } from "@/features/scanner/components/camera-tuning-panel";
import { CameraTuningToggle } from "@/features/scanner/components/camera-tuning-toggle";
import { useCameraTuning } from "@/features/scanner/api/use-camera-tuning";
import { useScanCapture } from "@/features/scanner/api/use-scan-capture";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { LiveCardOutline } from "@/features/scanner/components/live-card-outline";
import { ScanOptionsSheet } from "@/features/scanner/components/scan-options-sheet";
import { ScanResultPanel } from "@/features/scanner/components/scan-result-panel";
import { ScanRemovalQueueSheet } from "@/features/scanner/components/scan-removal-queue-sheet";
import { ScanTipsSheet } from "@/features/scanner/components/scan-tips-sheet";
import { ScannerControlsSheet } from "@/features/scanner/components/scanner-controls-sheet";
import { SessionScansSheet } from "@/features/scanner/components/session-scans-sheet";
import { OrderSortProgressSheet } from "@/features/scanner/components/order-sort-progress-sheet";
import { ShutterButton } from "@/features/scanner/components/shutter-button";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useAppState } from "@/hooks/use-app-state";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { useTheme } from "@/hooks/use-theme";
import {
  ANY_SET_OPTION,
  CAMERA_CONTROL_SIZE,
  CAMERA_STATUS_MIN_WIDTH,
  CARD_SET_PICKER_LIMIT,
  IDENTIFYING_PHASES,
  HAND_SCAN_LIVE_DETECTION_PAUSED_PHASES,
  LIVE_DETECTION_PAUSED_PHASES,
  NOT_FOIL_OPTION_VALUE,
  PAUSE_TONES,
  SECOND_ATTEMPT_PAUSE_REASON_VALUES,
  RUNNING_PHASES,
  SCAN_REMOVAL_NOTICE_TONES,
  SCAN_TABLET_CONTROLS_WIDTH,
  SCAN_TABLET_SIDE_PANEL_WIDTH,
  SORTER_MOVING_PHASES,
} from "@/lib/constants/scanner";
import { REGULAR_WIDTH_GUTTER } from "@/lib/constants/layout";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CAMERA_TOP_SCRIM_GRADIENT } from "@/lib/constants/ui";
import { SCANNER_QR_REPEAT_MS } from "@/lib/constants/phone-camera";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { useIsOnline } from "@/hooks/use-is-online";
import { SCAN_TIPS_SEEN_KEY } from "@/lib/constants/storage-keys";
import type { CameraNoticeStackItem, ScanFeedEntry, ScanTargetSheetRow } from "@/lib/interfaces/scanner";
import { readKv, writeKv } from "@/lib/storage/kv";
import { useOpenStorageLabel } from "@/features/storage/api/use-open-storage-label";
import { useCardCorrection } from "@/features/cards/api/use-card-correction";
import { useCardDeletion } from "@/features/cards/api/use-card-deletion";
import { usePendingSaves } from "@/features/scanner/api/use-pending-saves";

export default function ScanScreen() {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const focused = useIsFocused();
  const cameraMounted = useCameraMountReady(focused);
  const appState = useAppState();
  const isOnline = useIsOnline();
  const sorter = useSorter();
  const orgId = useActiveOrgId();
  const { collection, collections, collectionsQuery, setScanTargetGuid } = useScanTarget();
  const { showToast } = useToast();
  const { sets: presets, activeSet } = useRulesData();
  const activePreset = activeSet?.isActive ? activeSet : null;
  const activePresetMode = binSetMode(activePreset);
  const presetPicker = usePresetPicker();
  const presetLabel =
    presetPicker.label && activePresetMode !== "rules"
      ? `${presetPicker.label} · ${t(`rules.modes.${activePresetMode}.title`)}`
      : presetPicker.label;
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false);
  const [targetSheetOpen, setTargetSheetOpen] = useState(false);
  const [destinationPickerOpen, setDestinationPickerOpen] = useState(false);
  const scanDestination = useScanDestination();
  const destinationLabel = sorter.isReady
    ? t("scan.destination.sorterChip")
    : scanDestination.sortsCards
      ? t("scan.destination.sortChip")
      : scanDestination.storageLocation
        ? t("scan.destination.storageChip", { name: scanDestination.storageLocation.name })
        : t("scan.destination.noLocationChip");
  const pricing = usePricing();
  const formatPrice = pricing.format;
  const openBuy = useOpenBuy(collection?.guid ?? null);
  const canStartBuy = useCanStartBuy(collection?.guid ?? null);
  const [buySheetOpen, setBuySheetOpen] = useState(false);
  const [buySheetBuy, setBuySheetBuy] = useState<IntakeLot | null>(null);
  const openBuySheet = (buy: IntakeLot) => {
    setBuySheetBuy(buy);
    setBuySheetOpen(true);
  };
  const [finishedBuy, setFinishedBuy] = useState<IntakeLot | null>(null);
  const [acceptingBuy, setAcceptingBuy] = useState<IntakeLot | null>(null);
  const currentAcceptingBuy = openBuy?.bulkJob?.kind === "intakeAccept" ? openBuy : null;
  if (currentAcceptingBuy?.guid !== acceptingBuy?.guid) {
    if (acceptingBuy && !openBuy && acceptingBuy.collectionGuid === collection?.guid) setFinishedBuy(acceptingBuy);
    setAcceptingBuy(currentAcceptingBuy);
  }
  if (finishedBuy && (openBuy || finishedBuy.collectionGuid !== collection?.guid)) setFinishedBuy(null);
  const intakeCancel = useCancelIntake(openBuy);
  const openBuyLabel = openBuy?.bulkJob
    ? openBuy.bulkJob.hasFailed
      ? t("bulkJobs.failedTitle", {
          task: t(`bulkJobs.task.${bulkJobLabel(openBuy.bulkJob)}`, { name: openBuy.customerName }),
        })
      : t(`bulkJobs.running.${bulkJobLabel(openBuy.bulkJob)}`, {
          name: openBuy.customerName,
          percent: bulkJobPercent(openBuy.bulkJob),
        })
    : openBuy
    ? openBuy.sourceType === "opened"
      ? t("scan.buy.openingWithCount", { name: openBuy.customerName, count: openBuy.cardCount })
      : openBuy.cashOffer != null
      ? t(`scan.buy.lineWithOffer.${openBuy.sourceType}`, { name: openBuy.customerName, amount: formatPrice(openBuy.cashOffer) })
      : t(`scan.buy.line.${openBuy.sourceType}`, { name: openBuy.customerName })
    : null;
  const [presetPickerOpen, setPresetPickerOpen] = useState(false);
  const [cameraPickerOpen, setCameraPickerOpen] = useState(false);
  const [setPickerOpen, setSetPickerOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [conditionPickerOpen, setConditionPickerOpen] = useState(false);
  const conditionGrades = useConditionGrades();
  const [foilPickerOpen, setFoilPickerOpen] = useState(false);
  const [matchLanguagePickerOpen, setMatchLanguagePickerOpen] = useState(false);
  const closePickerAndReturnToOptions = (setIsPickerOpen: (isOpen: boolean) => void) => {
    setIsPickerOpen(false);
    setOptionsOpen(true);
  };
  const { data: binSets } = useQuery(binSetsQueryOptions(orgId));
  const permission = useCameraPermission();
  const camera = useCameraChoice();
  const device = camera.device;
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const cameraRef = useRef<CameraRef>(null);
  const { photoOutput, liveFrameOutput, grabLiveFrame, capture } = useScanCapture(cameraRef);
  const layoutClass = useLayoutClass();
  const showsScanSidePanel = layoutClass.isRegularWidth && layoutClass.isLandscape;
  const showsTabletPortraitControls = layoutClass.isRegularWidth && !layoutClass.isLandscape;
  const cameraTuning = useCameraTuning(device, cameraRef);
  const [isCameraTuningOpen, setIsCameraTuningOpen] = useState(false);
  const session = useScanSession({ capture, grabLiveFrame });
  const scanConditionGrade = conditionGrades.gradeOf({
    condition: session.scanCondition,
    cardmarketCondition: session.scanCardmarketCondition,
  });
  const scanPile = useScanPile();
  const inPile = session.scansIntoPile;
  const foilTypes = (inPile ? scanPile.game : collection?.game)?.foilTypes ?? [];
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((game) => game.isActive);
  const [pileGamePickerOpen, setPileGamePickerOpen] = useState(false);
  const [pileLanguagePickerOpen, setPileLanguagePickerOpen] = useState(false);
  const { data: pileGameLanguages = [] } = useQuery(gameLanguagesQueryOptions(scanPile.game?.guid ?? null));
  const canChooseMatchLanguages = billing?.featureFlags?.collectionMatchLanguages === true && !inPile;
  const { data: collectionGameLanguages = [] } = useQuery(
    gameLanguagesQueryOptions(canChooseMatchLanguages ? (collection?.game?.guid ?? null) : null),
  );
  const toggleMatchLanguage = useToggleMatchLanguage(collection, () => setMatchLanguagePickerOpen(false));
  const matchLanguageCollection =
    canChooseMatchLanguages && collection && collectionGameLanguages.length > 1 ? collection : null;
  const matchLanguageLabel = matchLanguageCollection
    ? matchLanguagesSummary(matchLanguageCollection, t("collections.everyLanguage"))
    : "";
  const languageName = (lang: string) =>
    lang === CARD_SEARCH_ALL_LANGUAGES ? t("scanPile.allLanguages") : (LANGUAGE_LABELS[lang] ?? lang);
  const pileLabel = scanPile.scope
    ? [scanPile.game?.name ?? scanPile.scope.gameKey, languageName(scanPile.scope.lang)].join(" · ")
    : t("scanPile.chooseGame");
  const pileSummary = useMemo(
    () =>
      summarizeScanSession(
        scanPile.cards.map((card) => ({ card, isMatched: true, saveState: "inPile" as const })),
        ({ card }) =>
          pricing.priceOf(card.card, { isFoil: !!card.isFoil, foilType: card.foilType, stamp: card.stamp }, card.condition),
      ),
    [scanPile.cards, pricing],
  );
  useScanResultAnnouncements(session.feed);
  const hasScanTools = billing?.featureFlags?.mobileScanTools === true;
  const canMarkScans = hasScanTools && billing?.featureFlags?.scanCardMarking === true && !sorter.isConnected;
  const [isMarkingOpen, setIsMarkingOpen] = useState(false);
  const markScan = useScanMarks({
    feed: session.feed,
    updateFeedEntry: session.updateFeedEntry,
    replacePileCard: scanPile.replace,
  });
  const unmatchedRate = useUnmatchedRateWarning(session.feed, hasScanTools);
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const scannedGameKey = (inPile ? scanPile.game : collection?.game)?.key ?? null;
  const canSuggestOcr =
    orgSettings?.ocrEnabled === false && !!scannedGameKey && !!OCR_REGIONS_BY_GAME_KEY[scannedGameKey];
  const binSummary = summarizeBinLevels(session.binFillLevels);
  const showsBinLevels =
    hasScanTools &&
    !inPile &&
    !session.removal.isEnabled &&
    session.sortsCards &&
    session.binFillLevels.length > 0 &&
    (sorter.isReady || (session.handScanActive && session.handScanBins));
  const binSummaryLabel = binSummary.fullest
    ? t("scan.bins.fullest", { number: binSummary.fullest.binNumber, percent: binSummary.fullest.percent })
    : t("scan.bins.total", { count: binSummary.totalCards });
  const orderSortProgress = session.orderSortProgress;
  const { data: cardSets } = useQuery({
    ...cardSetsQueryOptions(collection?.guid ?? null),
    enabled: !!collection?.guid && (setPickerOpen || session.forcedSetCodes.length > 0),
  });
  const choosePresetAfterEmptyingBins = (value: string) => {
    const bins =
      sorter.isConnected && !presetPicker.selected.includes(value)
        ? session.binsHoldingCards()
        : [];
    if (bins.length === 0) {
      presetPicker.choose(value);
      return;
    }
    const claimedBins = storesEmptiedBinCards(session.binSet)
      ? session.binConfigs.filter(
          (bin) => bins.includes(bin.binNumber) && bin.claimedStorageLocation != null,
        )
      : [];
    const description = t("scan.presetSwitch.description", {
      count: bins.length,
      bins: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(bins.map(String)),
      next: presetPicker.options.find((option) => option.value === value)?.label ?? "",
    });
    Alert.alert(
      t("scan.presetSwitch.title"),
      claimedBins.length > 0
        ? `${description} ${t("scan.emptyBin.storeDescription", {
            locations: claimedBins
              .map((bin) =>
                t("scan.emptyBin.storeBin", { bin: bin.binNumber, location: bin.claimedStorageLocation?.name ?? "" }),
              )
              .join(", "),
          })}`
        : description,
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("scan.presetSwitch.switchWithoutEmptying"), onPress: () => presetPicker.choose(value) },
        {
          text: t("scan.presetSwitch.emptyBins", { count: bins.length }),
          onPress: () =>
            void session.emptyBinsInSession(bins).then((emptied) => {
              if (emptied) presetPicker.choose(value);
              else Alert.alert(t("scan.emptyBin.failed"));
            }),
        },
      ],
    );
  };
  const [markFullBinsEmptyFailed, setMarkFullBinsEmptyFailed] = useState(false);
  const markFullBinsEmpty = () => {
    setMarkFullBinsEmptyFailed(false);
    void session.markFullBinsEmpty().then((marked) => setMarkFullBinsEmptyFailed(!marked));
  };
  const emptiesCompletePacks = session.pauseReason === "repack-complete";
  const confirmEmptyBins = (binNumbers: number[], onConfirm: () => void) => {
    const claimedBins =
      emptiesCompletePacks || !storesEmptiedBinCards(session.binSet)
        ? []
        : session.binConfigs.filter(
            (bin) => binNumbers.includes(bin.binNumber) && bin.claimedStorageLocation != null,
          );
    Alert.alert(
      t("scan.emptyBin.confirmTitle", { bins: binNumbers.join(", ") }),
      claimedBins.length > 0
        ? t("scan.emptyBin.storeDescription", {
            locations: claimedBins
              .map((bin) =>
                t("scan.emptyBin.storeBin", { bin: bin.binNumber, location: bin.claimedStorageLocation?.name ?? "" }),
              )
              .join(", "),
          })
        : t("scan.emptyBin.confirmDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: claimedBins.length > 0 ? t("scan.emptyBin.storeConfirm") : t("scan.emptyBin.confirm"),
          onPress: onConfirm,
        },
      ],
    );
  };
  const confirmMarkFullBinsEmpty = () => confirmEmptyBins(session.fullBinNumbers, markFullBinsEmpty);
  const emptyBin = (binNumber: number) =>
    confirmEmptyBins(
      [binNumber],
      () =>
        void session.emptyBinsInSession([binNumber]).then((emptied) => {
          if (emptied) AccessibilityInfo.announceForAccessibility(t("scan.bins.emptied", { number: binNumber }));
          else Alert.alert(t("scan.emptyBin.failed"));
        }),
    );
  const forcedSetName =
    session.forcedSetCodes.length === 0
      ? t("scan.options.anySet")
      : session.forcedSetCodes.length === 1
        ? (cardSets?.find((cardSet) => cardSet.code === session.forcedSetCodes[0])?.name ??
          session.forcedSetCodes[0].toUpperCase())
        : t("scan.options.setCount", { count: session.forcedSetCodes.length });
  const controlCardDescription = session.controlCardNotice
    ? listScannerControlActions(session.controlCardNotice.command, {
        collectionName: (guid) => collections.find((c) => c.guid === guid)?.name ?? guid,
        presetName: (guid) => binSets?.find((binSet) => binSet.guid === guid)?.name ?? guid,
        setName: (code) => cardSets?.find((cardSet) => cardSet.code === code)?.name ?? code.toUpperCase(),
        conditionName: (condition) => t(`cardDetail.conditions.${condition}`),
      })
        .map((action) => t(`scan.controlCards.actions.${action.key}`, action.values))
        .join(", ")
    : "";
  const retainedSettings = session.retainedSettingsNotice?.settings;
  const retainedSettingsDescription = retainedSettings
    ? [
        retainedSettings.foilType ? t("scan.retainedSettings.foil", { type: retainedSettings.foilType }) : null,
        conditionGrades.gradeOf(retainedSettings) !== DEFAULT_CARD_CONDITION
          ? t("scan.retainedSettings.condition", {
              condition: conditionGrades.labelOf(retainedSettings),
            })
          : null,
        retainedSettings.preferredSetCodes.length > 0
          ? t("scan.retainedSettings.sets", {
              count: retainedSettings.preferredSetCodes.length,
              sets: retainedSettings.preferredSetCodes.map((code) => code.toUpperCase()).join(", "),
            })
          : null,
      ]
        .filter((description) => description !== null)
        .join(", ")
    : "";
  const working = RUNNING_PHASES.includes(session.phase);
  const torch = useCameraTorch(device, cameraRef);
  const isLiveDetectionActive =
    cameraMounted && appState === "active" && !!device && permission.hasPermission && !session.modelError;
  const openStorageLabel = useOpenStorageLabel();
  const openOrderPick = useOpenOrderPick();
  const lastQrLinkRef = useRef<{ linkKey: string; seenAt: number } | null>(null);
  const scannerQr = useScannerQrWatcher({
    active:
      cameraMounted &&
      appState === "active" &&
      !!device &&
      permission.hasPermission &&
      !working &&
      !LIVE_DETECTION_PAUSED_PHASES.includes(session.phase),
    onQrLink: (qrLink) => {
      const linkKey = JSON.stringify(qrLink);
      const last = lastQrLinkRef.current;
      if (last && last.linkKey === linkKey && Date.now() - last.seenAt < SCANNER_QR_REPEAT_MS) return;
      lastQrLinkRef.current = { linkKey, seenAt: Date.now() };
      if (session.isRunning) session.pause();
      if (qrLink.kind === "storage-label") {
        openStorageLabel(qrLink.storageLabel);
      } else if (qrLink.kind === "order-pick") {
        openOrderPick(qrLink.orderPick);
      } else if (qrLink.kind === "share-link") {
        router.push({ pathname: "/shared-link", params: { ...qrLink.shareLink } });
      } else if (qrLink.kind === "public-share-link") {
        router.push({ pathname: "/shared-link", params: { publicLinkGuid: qrLink.linkGuid } });
      } else if (qrLink.kind === "short-link") {
        router.push({ pathname: "/shared-link", params: { shortCode: qrLink.shortCode } });
      } else {
        router.push({ pathname: "/desktop-camera/[guid]", params: { guid: qrLink.collectionGuid } });
      }
    },
  });
  const cameraIsAvailable = focused && appState === "active";
  const { isRunning: sessionIsRunning, pause: pauseSession } = session;
  useEffect(() => {
    if (!cameraIsAvailable && sessionIsRunning) pauseSession();
  }, [cameraIsAvailable, sessionIsRunning, pauseSession]);
  const [tipsOpen, setTipsOpen] = useState(() => readKv(SCAN_TIPS_SEEN_KEY) !== "true");
  const closeTips = () => {
    setTipsOpen(false);
    writeKv(SCAN_TIPS_SEEN_KEY, "true");
  };
  const showsOpenBuyLine = !inPile && !!openBuy && !!openBuyLabel && !session.removal.isEnabled;
  const isSorterSessionRunning = session.isRunning && !session.handScanActive;
  const showsStartBuyLine =
    !inPile && !!collection && !openBuy && canStartBuy && !isSorterSessionRunning && !session.removal.isEnabled;
  const scanBuyTips = useBusinessTips(
    "scanBuy",
    (showsOpenBuyLine || showsStartBuyLine) && !tipsOpen && !session.isRunning,
  );
  const latestFeedEntry = session.feed[0];
  const [alternativesOpenScanId, setAlternativesOpenScanId] = useState<string | null>(null);
  const [dismissedScanId, setDismissedScanId] = useState<string | null>(null);
  const [swappingScanId, setSwappingScanId] = useState<string | null>(null);
  const { pendingCount } = usePendingSaves();
  const deleteCards = useCardDeletion();
  const cardCorrection = useCardCorrection(latestFeedEntry?.collectionGuid ?? collection?.guid ?? "");
  const { priceOf } = pricing;
  const sessionSummary = useMemo(
    () =>
      summarizeScanSession(
        session.feed.map((entry) => ({ entry, isMatched: entry.card !== null, saveState: entry.saveState })),
        ({ entry }) =>
          entry.card ? priceOf(entry.card, { isFoil: !!entry.isFoil, foilType: entry.foilType, stamp: entry.stamp }, entry.condition) : null,
      ),
    [session.feed, priceOf],
  );
  const scanModeLabel = sorter.isReady
    ? t("scan.status.modes.sorter")
    : session.removal.isActive
      ? t("scan.status.modes.removing")
      : session.handScanActive
        ? t("scan.status.modes.handScan")
        : t("scan.status.modes.scanOnce");
  const statusText = [
    scanModeLabel,
    session.phase === "loading-models" && session.modelDownloadPercent != null
      ? t("scan.status.downloadingModels", { percent: session.modelDownloadPercent })
      : session.tracksHandScannedCards && IDENTIFYING_PHASES.includes(session.phase)
        ? t("scan.handScanNextCard")
        : t(`scan.phase.${session.phase}`),
    ...(isOnline ? [] : [t("scan.status.offline")]),
  ].join(" · ");
  useScanStatusAnnouncements(session.phase, statusText);
  useScanLiveActivity({
    isActive: session.isRunning && focused,
    phase: session.phase,
    collectionName: inPile ? pileLabel : (collection?.name ?? null),
    sessionCount: session.sessionCount,
    lastCardName: session.feed.find((entry) => entry.card)?.card?.name ?? null,
    lastBinNumber: session.feed[0]?.binNumber ?? null,
  });
  const [sessionOpen, setSessionOpen] = useState(false);
  const [binsOpen, setBinsOpen] = useState(false);
  const [orderSortProgressOpen, setOrderSortProgressOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [removalQueueOpen, setRemovalQueueOpen] = useState(false);
  const [removalBinPickerOpen, setRemovalBinPickerOpen] = useState(false);
  const removalBinOptions = session.binConfigs
    .filter((bin) => !bin.isDisabled)
    .sort((first, second) => first.binNumber - second.binNumber)
    .map((bin) => ({
      value: String(bin.binNumber),
      label: bin.isCatchAll
        ? t("scan.removal.catchAllBinOption", { number: bin.binNumber })
        : t("scan.removal.binOption", { number: bin.binNumber }),
    }));
  const removalBinLabel = removalBinOptions.find(
    (option) => option.value === String(session.removal.removalBinNumber),
  )?.label;
  const showRemovalChip = session.removal.isActive || session.removal.entries.length > 0;
  const removalNotice = session.removal.notice;
  const changeRemoveMode = (isRemoveMode: boolean) => {
    session.removal.setIsEnabled(isRemoveMode);
    if (isRemoveMode) session.setHandScan(true);
  };
  const sorterDriven = sorter.isReady || session.handScanActive;
  const startsHandScanAutomatically = session.handScanActive && !sorter.isConnected && !session.removal.isEnabled;
  const isAnySheetOpen =
    tipsOpen ||
    targetSheetOpen ||
    scanBuyTips.isOpen ||
    collectionPickerOpen ||
    destinationPickerOpen ||
    presetPickerOpen ||
    cameraPickerOpen ||
    setPickerOpen ||
    optionsOpen ||
    conditionPickerOpen ||
    foilPickerOpen ||
    matchLanguagePickerOpen ||
    buySheetOpen ||
    sessionOpen ||
    binsOpen ||
    controlsOpen ||
    removalQueueOpen ||
    removalBinPickerOpen ||
    pileGamePickerOpen ||
    pileLanguagePickerOpen ||
    orderSortProgressOpen;
  const [isHandScanHeldForInterruption, setIsHandScanHeldForInterruption] = useState(false);
  const pauseScanSession = session.pause;
  const startScanSession = session.start;
  const holdsHandScanForSheet = isAnySheetOpen && startsHandScanAutomatically && session.isRunning;
  useEffect(() => {
    if (!holdsHandScanForSheet) return;
    setIsHandScanHeldForInterruption(true);
    pauseScanSession();
  }, [holdsHandScanForSheet, pauseScanSession]);
  const beginsHandScanNow =
    focused &&
    cameraMounted &&
    startsHandScanAutomatically &&
    session.canStart &&
    !isAnySheetOpen &&
    (session.pauseReason === null || isHandScanHeldForInterruption);
  useEffect(() => {
    if (!beginsHandScanNow) return;
    setIsHandScanHeldForInterruption(false);
    startScanSession();
  }, [beginsHandScanNow, startScanSession]);
  const holdHandScanWhileAway = () => {
    if (!session.isRunning) return;
    if (startsHandScanAutomatically) setIsHandScanHeldForInterruption(true);
    session.pause();
  };
  const openCardDetail = (entry: ScanFeedEntry) => {
    holdHandScanWhileAway();
    if (!entry.collectionGuid) return;
    router.push({ pathname: "/card/[scanId]", params: { scanId: entry.scanId, guid: entry.collectionGuid } });
  };
  const queryClient = useQueryClient();
  const scannedCardOpener = (entry: ScanFeedEntry): (() => void) | undefined => {
    const card = entry.card;
    if (!card) return undefined;
    if (entry.collectionGuid && entry.saveState === "saved") return () => openCardDetail(entry);
    const gameKey = card.gameKey ?? entry.gameKey ?? (inPile ? scanPile.scope?.gameKey : collection?.game?.key);
    if (!gameKey) return undefined;
    return () => {
      holdHandScanWhileAway();
      openCatalogCard(queryClient, gameKey, card);
    };
  };
  const openPile = () => {
    holdHandScanWhileAway();
    router.push("/scan-pile");
  };
  const fixScan = (entry: ScanFeedEntry) => {
    const showsStripFirst =
      entry.alternatives.length > 0 && !entry.lowConfidence && alternativesOpenScanId !== entry.scanId;
    if (showsStripFirst) {
      setAlternativesOpenScanId(entry.scanId);
      return;
    }
    if (entry.saveState === "inPile") openPile();
    else openCardDetail(entry);
  };
  const undoScan = (entry: ScanFeedEntry) => {
    const card = entry.card;
    if (!card) return;
    if (entry.saveState === "inPile") {
      const removed = scanPile.remove([entry.scanId]);
      session.updateFeedEntry(entry.scanId, { saveState: "removed" });
      showToast({
        message: t("scanPile.removed", { name: card.name }),
        action: {
          label: t("scanPile.undo"),
          onPress: () => {
            scanPile.restore(removed);
            session.updateFeedEntry(entry.scanId, { saveState: "inPile" });
          },
        },
      });
      return;
    }
    if (!entry.collectionGuid) return;
    deleteCards({
      collectionGuid: entry.collectionGuid,
      scanIds: [entry.scanId],
      message:
        entry.binNumber != null
          ? t("scan.panel.removedFromBin", { name: card.name, bin: entry.binNumber })
          : t("scan.panel.removed", { name: card.name }),
      onHidden: () => session.updateFeedEntry(entry.scanId, { saveState: "removed" }),
      onRestored: () => session.updateFeedEntry(entry.scanId, { saveState: "saved" }),
    });
  };
  const swapToAlternative = async (entry: ScanFeedEntry, alternative: PlayingCardWithDistance) => {
    const card = entry.card;
    if (!card) return;
    if (entry.saveState === "inPile") {
      scanPile.replace(entry.scanId, {
        card: { ...alternative, distance: 0, confidence: 1 },
        lang: alternative.lang ?? scanPile.cards.find((pileCard) => pileCard.scanId === entry.scanId)?.lang,
        lowConfidenceMatch: undefined,
        alternativeMatches: scanPanelAlternatives(alternative, [card, ...entry.alternatives]),
      });
      session.updateFeedEntry(entry.scanId, {
        card: { ...alternative, distance: 0, confidence: 1 },
        lowConfidence: false,
        alternatives: scanPanelAlternatives(alternative, [card, ...entry.alternatives]),
      });
      setAlternativesOpenScanId(null);
      AccessibilityInfo.announceForAccessibility(t("scan.panel.swapped", { name: alternative.name }));
      return;
    }
    setSwappingScanId(entry.scanId);
    try {
      await cardCorrection.correct(
        {
          scanId: entry.scanId,
          card,
          scannedAt: entry.scannedAt,
          binNumber: entry.binNumber,
          isFoil: entry.isFoil,
          foilType: entry.foilType,
          condition: entry.condition,
        },
        alternative,
      );
      session.updateFeedEntry(entry.scanId, {
        card: { ...alternative, distance: 0, confidence: 1 },
        lowConfidence: false,
        alternatives: scanPanelAlternatives(alternative, [card, ...entry.alternatives]),
      });
      setAlternativesOpenScanId(null);
      AccessibilityInfo.announceForAccessibility(t("scan.panel.swapped", { name: alternative.name }));
    } catch {
      showToast({ message: t("scan.panel.swapFailed"), tone: "destructive" });
    } finally {
      setSwappingScanId(null);
    }
  };
  const explainSorterSessionLock = () => showToast({ message: t("scan.pauseToChange") });
  const canScanOnce = (!!collection || inPile) && !session.modelError && session.phase !== "loading-models";
  const phaseColor =
    session.phase === "error"
      ? colors.destructive
      : working
        ? colors.success
        : session.phase === "paused" || session.phase === "loading-models"
          ? colors.warning
          : undefined;
  const pauseNotice = session.phase === "paused" && session.pauseReason && session.pauseReason !== "user";
  const emergencyStopped = session.pauseReason === "emergency-stop";
  const [resettingSorter, setResettingSorter] = useState(false);
  const stopSorter = () => {
    AccessibilityInfo.announceForAccessibility(t("scan.pause.emergency-stop.title"));
    void session.emergencyStop();
  };
  const resetSorter = async () => {
    setResettingSorter(true);
    try {
      await session.resetAfterEmergencyStop();
    } finally {
      setResettingSorter(false);
    }
  };
  const cameraLabel = (index: number) =>
    camera.devices[index]?.localizedName || t("scan.options.cameraFallback", { number: index + 1 });
  const selectedCameraIndex = camera.devices.findIndex((d) => d.id === device?.id);

  const keepsScreenAwake = session.isRunning && focused;
  useEffect(() => {
    if (!keepsScreenAwake) return;
    void activateKeepAwakeAsync();
    return () => {
      void deactivateKeepAwake();
    };
  }, [keepsScreenAwake]);

  if (!permission.hasPermission) {
    return (
      <Screen header={<PageHeader title={t("tabs.scan")} />}>
        <CameraPermissionEmptyState
          canRequestPermission={permission.canRequestPermission}
          onRequestPermission={() => void permission.requestPermission()}
        />
      </Screen>
    );
  }

  const collectionNotice = inPile ? null : !collection && collectionsQuery.isPending ? null : !collection && collectionsQuery.isError ? (
    <CameraNotice
      tone="destructive"
      title={t("collections.loadFailed")}
      actionLabel={t("recovery.retry")}
      onAction={() => void collectionsQuery.refetch()}
    />
  ) : !collection && collections.length === 0 ? (
    <CameraNotice
      tone="warning"
      title={t("scan.noCollectionsTitle")}
      description={t("scan.noCollectionsDescription")}
      actionLabel={t("collections.new")}
      onAction={() => router.push("/collection-new")}
    />
  ) : !collection ? (
    <CameraNotice
      tone="warning"
      title={t("scan.noCollectionTitle")}
      description={t("scan.noCollectionDescription")}
      actionLabel={t("scan.chooseCollection")}
      onAction={() => setCollectionPickerOpen(true)}
    />
  ) : null;
  const pauseReasonNotice = !pauseNotice ? null : emergencyStopped ? (
    <CameraNotice
      tone={PAUSE_TONES["emergency-stop"]}
      title={t("scan.pause.emergency-stop.title")}
      description={t(`scan.pause.emergency-stop.${session.pauseDetail ?? "stopped"}`)}
      actionLabel={resettingSorter ? undefined : t("scan.pause.emergency-stop.reset")}
      onAction={() => void resetSorter()}
    />
  ) : (session.pauseReason === "bin-full" || emptiesCompletePacks) && markFullBinsEmptyFailed ? (
    <CameraNotice
      tone="destructive"
      title={t("scan.emptyBin.failed")}
      actionLabel={t("recovery.retry")}
      onAction={markFullBinsEmpty}
    />
  ) : session.pauseReason ? (
    <CameraNotice
      tone={PAUSE_TONES[session.pauseReason]}
      title={t(`scan.pause.${session.pauseReason}.title`)}
      description={t(`scan.pause.${session.pauseReason}.description`, {
        detail: session.pauseDetail ?? "",
        bins: session.pauseBinNumbers.join(", "),
      })}
      {...((session.pauseReason === "bin-full" || emptiesCompletePacks) && session.fullBinNumbers.length > 0
        ? {
            actionLabel: emptiesCompletePacks ? t("scan.emptyBin.emptyAllAction") : t("scan.emptyBin.action"),
            onAction: confirmMarkFullBinsEmpty,
          }
        : {})}
      {...(SECOND_ATTEMPT_PAUSE_REASON_VALUES.includes(session.pauseReason)
        ? {
            actionLabel: t("scan.secondAttempt.tryAgain"),
            onAction: session.tryScanAgain,
            secondaryActionLabel: t("scan.secondAttempt.sortAnyway"),
            onSecondaryAction: session.resume,
          }
        : {})}
    />
  ) : null;
  const notices: CameraNoticeStackItem[] = [
    session.modelError
      ? {
          key: "model-error",
          element: (
            <CameraNotice
              tone="destructive"
              title={t("scan.modelErrorTitle")}
              description={session.modelError}
              actionLabel={t("recovery.retry")}
              onAction={session.retryModelLoad}
            />
          ),
        }
      : null,
    pauseReasonNotice ? { key: `pause-${session.pauseReason}`, element: pauseReasonNotice } : null,
    session.heldHandScanRepeat
      ? {
          key: "repeat-card",
          element: (
            <CameraNotice
              tone="info"
              title={t("scan.repeatCard.title", { name: session.heldHandScanRepeat.cardName })}
              description={t("scan.repeatCard.description")}
              actionLabel={t("scan.repeatCard.action")}
              onAction={session.addHeldHandScanRepeat}
            />
          ),
        }
      : null,
    collectionNotice ? { key: "collection", element: collectionNotice } : null,
    collection && presetPicker.isError
      ? { key: "preset", element: <CameraNotice tone="destructive" title={t("rules.activateFailed")} /> }
      : null,
    collection && sorter.notice
      ? {
          key: "sorter-restarted",
          element: (
            <CameraNotice
              tone="warning"
              title={t("sorter.restarted.title")}
              description={t(`sorter.resetReasons.${sorter.notice.reason}`)}
              actionLabel={t("common.dismiss")}
              onAction={sorter.dismissNotice}
            />
          ),
        }
      : null,
    collection && session.controlCardNotice
      ? {
          key: session.controlCardNotice.noticeId,
          element: <CameraNotice tone="success" title={t("scan.controlCards.applied")} description={controlCardDescription} />,
        }
      : null,
    collection && removalNotice
      ? {
          key: removalNotice.noticeId,
          element: (
            <CameraNotice
              tone={SCAN_REMOVAL_NOTICE_TONES[removalNotice.kind]}
              title={t(`scan.removal.notice.${removalNotice.kind}`, {
                name: removalNotice.cardName ?? "",
                count: removalNotice.removedCount ?? 0,
              })}
            />
          ),
        }
      : null,
    unmatchedRate.isWarningShown
      ? {
          key: "unmatched-rate",
          element: (
            <CameraNotice
              tone="warning"
              title={t("scan.unmatchedRate.title")}
              description={t(canSuggestOcr ? "scan.unmatchedRate.descriptionWithOcr" : "scan.unmatchedRate.description")}
              secondaryActionLabel={t("scan.unmatchedRate.tips")}
              onSecondaryAction={() => {
                unmatchedRate.dismissWarning();
                setTipsOpen(true);
              }}
              actionLabel={t("common.dismiss")}
              onAction={unmatchedRate.dismissWarning}
            />
          ),
        }
      : null,
    collection && session.retainedSettingsNotice
      ? {
          key: session.retainedSettingsNotice.noticeId,
          element: (
            <CameraNotice
              tone="info"
              title={t("scan.retainedSettings.title")}
              description={retainedSettingsDescription}
              actionLabel={t("scan.retainedSettings.reset")}
              onAction={session.resetScanSettings}
            />
          ),
        }
      : null,
  ].filter((notice) => notice !== null);

  const closeTargetSheetAnd = (next: () => void) => () => {
    setTargetSheetOpen(false);
    next();
  };
  const pileTargetRows: ScanTargetSheetRow[] = [
    {
      key: "pile-game",
      icon: "game",
      title: t("scanPile.game"),
      value: scanPile.game?.name ?? t("scanPile.chooseGame"),
      onPress: closeTargetSheetAnd(() => setPileGamePickerOpen(true)),
    },
    {
      key: "pile-language",
      icon: "language",
      title: t("scanPile.language"),
      value: scanPile.scope ? languageName(scanPile.scope.lang) : undefined,
      onPress: scanPile.game ? closeTargetSheetAnd(() => setPileLanguagePickerOpen(true)) : undefined,
    },
    {
      key: "pile",
      icon: "multiCard",
      title: t("scanPile.title"),
      value: t("scanPile.barCards", { count: scanPile.cards.length }),
      onPress: closeTargetSheetAnd(openPile),
    },
  ];
  const targetRows: ScanTargetSheetRow[] = inPile
    ? pileTargetRows
    : collection
    ? [
        {
          key: "collection",
          icon: "collections",
          title: t("scan.target.collection"),
          value: collection.name,
          onPress: closeTargetSheetAnd(
            isSorterSessionRunning ? explainSorterSessionLock : () => setCollectionPickerOpen(true),
          ),
        },
        ...(!session.removal.isEnabled
          ? [
              {
                key: "destination",
                icon: scanDestination.sortsCards ? ("rules" as const) : ("storage" as const),
                title: t("scan.target.destination"),
                value: destinationLabel,
                onPress: sorter.isReady
                  ? undefined
                  : closeTargetSheetAnd(
                      isSorterSessionRunning ? explainSorterSessionLock : () => setDestinationPickerOpen(true),
                    ),
              },
            ]
          : []),
        ...(openBuy && openBuyLabel && showsOpenBuyLine
          ? [
              {
                key: "buy",
                icon: "coins" as const,
                title: t("scan.target.buy"),
                value: openBuyLabel,
                onPress: closeTargetSheetAnd(
                  isSorterSessionRunning ? explainSorterSessionLock : () => openBuySheet(openBuy),
                ),
              },
            ]
          : []),
        ...(finishedBuy && !openBuy && !session.removal.isEnabled
          ? [
              {
                key: "finished-buy",
                icon: "check" as const,
                title: t("scan.target.buy"),
                value: t("bulkJobs.finished.intakeAccept", { name: finishedBuy.customerName }),
                onPress: closeTargetSheetAnd(() => {
                  const guid = finishedBuy.guid;
                  setFinishedBuy(null);
                  router.push({ pathname: "/business/intake/[guid]", params: { guid } });
                }),
              },
            ]
          : []),
        ...(showsStartBuyLine
          ? [
              {
                key: "start-buy",
                icon: "plus" as const,
                title: t("scan.buy.start"),
                onPress: closeTargetSheetAnd(() =>
                  router.push({ pathname: "/business/intake-new", params: { collectionGuid: collection.guid } }),
                ),
              },
            ]
          : []),
        ...(showRemovalChip
          ? [
              {
                key: "removal-queue",
                icon: "trash" as const,
                title: t("scan.target.removalQueue"),
                value: t("scan.removal.queued", { count: session.removal.entries.length }),
                onPress: closeTargetSheetAnd(() => setRemovalQueueOpen(true)),
              },
            ]
          : []),
        ...(session.removal.isEnabled && sorter.isConnected && removalBinLabel
          ? [
              {
                key: "removal-bin",
                icon: "sorter" as const,
                title: t("scan.target.removalBin"),
                value: removalBinLabel,
                onPress: closeTargetSheetAnd(() => setRemovalBinPickerOpen(true)),
              },
            ]
          : []),
      ]
    : [];
  const targetSummary = inPile
    ? pileLabel
    : collection
    ? [
        collection.name,
        session.removal.isEnabled
          ? t("scan.removal.queued", { count: session.removal.entries.length })
          : destinationLabel,
      ].join(" · ")
    : t("scan.chooseCollection");
  const showsEmergencyStop =
    sorter.isConnected && !emergencyStopped && (session.isRunning || SORTER_MOVING_PHASES.includes(session.phase));
  const showsScanPanel =
    !!latestFeedEntry &&
    (!!collection || inPile) &&
    !session.removal.isActive &&
    latestFeedEntry.scanId !== dismissedScanId;
  const formattedSessionValue = sessionSummary.value != null ? formatPrice(sessionSummary.value) : null;

  const emergencyStopButton = showsEmergencyStop ? (
    <View pointerEvents="box-none" style={{ flexDirection: "row" }}>
      <Button
        variant="destructive"
        icon="handStop"
        label={t("scan.emergencyStop")}
        accessibilityHint={t("scan.emergencyStopHint")}
        onPress={stopSorter}
      />
    </View>
  ) : null;
  const scanResultPanel =
    showsScanPanel && latestFeedEntry ? (
      <ScanResultPanel
        entry={latestFeedEntry}
        isVisible={focused}
        canRetry={!sorterDriven && canScanOnce && !RUNNING_PHASES.includes(session.phase)}
        isSwapping={swappingScanId === latestFeedEntry.scanId}
        showsAlternatives={!!latestFeedEntry.lowConfidence || alternativesOpenScanId === latestFeedEntry.scanId}
        showsFinish={foilTypes.length > 0}
        onFix={() => fixScan(latestFeedEntry)}
        onUndo={() => undoScan(latestFeedEntry)}
        onRetry={session.scanOnce}
        onSearchByName={() => {
          holdHandScanWhileAway();
          router.push({
            pathname: "/unmatched-card",
            params: { guid: latestFeedEntry.collectionGuid ?? "", scanId: latestFeedEntry.scanId },
          });
        }}
        onPickAlternative={(alternative) => void swapToAlternative(latestFeedEntry, alternative)}
        onDismiss={() => setDismissedScanId(latestFeedEntry.scanId)}
        onOpenCard={scannedCardOpener(latestFeedEntry)}
        marking={
          canMarkScans &&
          (latestFeedEntry.saveState === "inPile" ||
            MARKABLE_SCAN_SAVE_STATES.includes(latestFeedEntry.saveState))
            ? {
                isOpen: isMarkingOpen,
                foilTypes,
                onOpenChange: setIsMarkingOpen,
                onMark: (mark) => markScan(latestFeedEntry, mark),
              }
            : undefined
        }
      />
    ) : null;
  const scanSessionBar =
    inPile && pileSummary.count > 0 ? (
      <ScanSessionBar
        summary={pileSummary}
        waitingToUploadCount={pendingCount}
        formattedValue={pileSummary.value != null ? formatPrice(pileSummary.value) : null}
        isPile
        onPress={openPile}
      />
    ) : sessionSummary.count > 0 || pendingCount > 0 ? (
      <ScanSessionBar
        summary={sessionSummary}
        waitingToUploadCount={pendingCount}
        formattedValue={formattedSessionValue}
        onPress={() => setSessionOpen(true)}
      />
    ) : null;
  const renderShutterRow = (leading: ReactNode) => (
    <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
      <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
        {leading}
      </View>
      {sorterDriven ? (
        <ShutterButton
          running={session.isRunning}
          icon={session.isRunning ? "pause" : "play"}
          label={
            session.isRunning ? t("scan.pauseAction") : session.phase === "paused" ? t("scan.resume") : t("scan.start")
          }
          disabled={emergencyStopped || (!session.isRunning && !session.canStart)}
          onPress={
            session.isRunning ? session.pause : session.phase === "paused" ? session.resume : session.start
          }
        />
      ) : (
        <ShutterButton
          running={false}
          icon="camera"
          label={t("scan.scanOnce")}
          disabled={!canScanOnce || RUNNING_PHASES.includes(session.phase)}
          onPress={session.scanOnce}
        />
      )}
      <View pointerEvents="box-none" style={{ flex: 1, alignItems: "flex-end" }}>
        {sorter.isConnected ? (
          <IconButton
            icon="adjust"
            variant="camera"
            size={CAMERA_CONTROL_SIZE}
            accessibilityLabel={t("scan.controls.open")}
            onPress={() => setControlsOpen(true)}
          />
        ) : null}
        {(inPile || (collection && !collection.sortsByGame)) && !sorter.isConnected && !isSorterSessionRunning ? (
          <IconButton
            icon="multiCard"
            variant="camera"
            size={CAMERA_CONTROL_SIZE}
            accessibilityLabel={t("batchScan.open")}
            onPress={() =>
              router.push({
                pathname: "/batch-scan",
                params: { mode: session.removal.isEnabled ? "remove" : "add" },
              })
            }
          />
        ) : null}
      </View>
    </View>
  );

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.camera, flexDirection: showsScanSidePanel ? "row" : "column" }}
    >
      <View style={{ flex: 1 }}>
        {device ? (
          cameraMounted ? (
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={cameraMounted && appState === "active"}
              outputs={[photoOutput, ...(liveFrameOutput ? [liveFrameOutput] : []), ...scannerQr.outputs]}
              resizeMode="cover"
              orientationSource="interface"
              zoom={cameraTuning.appliedZoom}
              enableNativeTapToFocusGesture={!cameraTuning.isFocusLocked}
              onStarted={() => {
                torch.onCameraStarted();
                cameraTuning.onCameraStarted();
              }}
            />
          ) : null
        ) : (
          <CameraEmptyStateFrame>
            <EmptyState icon="camera" title={t("scan.noCamera")} />
          </CameraEmptyStateFrame>
        )}
        {device ? (
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={t("scan.cameraPreview")}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {device ? (
          <LiveCardOutline
            grabLiveFrame={grabLiveFrame}
            isActive={isLiveDetectionActive}
            isPaused={(session.handScanActive
              ? HAND_SCAN_LIVE_DETECTION_PAUSED_PHASES
              : LIVE_DETECTION_PAUSED_PHASES
            ).includes(session.phase)}
            color={colors.primary}
            holdStillProgress={session.isRunning && session.handScanActive ? session.holdStillProgress : null}
            isIdentifying={IDENTIFYING_PHASES.includes(session.phase)}
            onDetection={session.trackLiveCorners}
            onLiveFrame={scannerQr.inspectLiveFrame}
          />
        ) : null}
        {session.heldHandScanRepeat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("scan.repeatCard.tapArea", { name: session.heldHandScanRepeat.cardName })}
            onPress={session.addHeldHandScanRepeat}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        <CameraColorScope>
          <View
            pointerEvents="box-none"
            style={{
              paddingTop: SPACING.md,
              paddingBottom: SPACING.xl,
              paddingHorizontal: SCREEN_GUTTER,
              gap: SPACING.md,
              experimental_backgroundImage: CAMERA_TOP_SCRIM_GRADIENT,
            }}
          >
            <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0 }}>
                <CameraTextRow
                  emphasis="title"
                  icon={session.removal.isEnabled ? "trash" : undefined}
                  label={targetSummary}
                  accessibilityLabel={
                    inPile || collection ? `${t("scan.target.title")}: ${targetSummary}` : t("scan.chooseCollection")
                  }
                  onPress={
                    inPile || collection
                      ? () => setTargetSheetOpen(true)
                      : collections.length === 0 && !collectionsQuery.isPending
                        ? () => router.push("/collection-new")
                        : () => setCollectionPickerOpen(true)
                  }
                />
              </View>
              <CameraTuningToggle
                tuning={cameraTuning}
                isOpen={isCameraTuningOpen}
                onToggle={() => setIsCameraTuningOpen((isOpen) => !isOpen)}
              />
              <TorchToggle torch={torch} />
              <SorterLedToggle leds={session.leds} />
              <IconButton
                icon="more"
                variant="camera"
                size={CAMERA_CONTROL_SIZE}
                accessibilityLabel={t("scan.options.title")}
                onPress={() => setOptionsOpen(true)}
              />
            </View>
            <View
              pointerEvents="box-none"
              style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.sm }}
            >
              {(collection || inPile) && !session.removal.isEnabled ? (
                <CameraSessionChip
                  label={scanConditionGrade}
                  accessibilityLabel={`${t("scan.options.condition")}: ${scanConditionGrade}, ${conditionGrades.labelOfGrade(scanConditionGrade)}`}
                  onPress={() => setConditionPickerOpen(true)}
                />
              ) : null}
              {(collection || inPile) && !session.removal.isEnabled && foilTypes.length > 0 ? (
                <CameraSessionChip
                  label={session.forcedFoilType ?? t("scan.options.notFoil")}
                  accessibilityLabel={`${t("scan.options.foilType")}: ${session.forcedFoilType ?? t("scan.options.notFoil")}`}
                  onPress={() => setFoilPickerOpen(true)}
                />
              ) : null}
              {matchLanguageCollection && !session.removal.isEnabled ? (
                <CameraSessionChip
                  label={matchLanguageLabel}
                  accessibilityLabel={`${t("scan.options.cardLanguages")}: ${matchLanguageLabel}`}
                  onPress={() => setMatchLanguagePickerOpen(true)}
                />
              ) : null}
              <View
                pointerEvents="box-none"
                accessibilityLiveRegion="polite"
                style={{ flex: 1, minWidth: CAMERA_STATUS_MIN_WIDTH, alignItems: "flex-end" }}
              >
                <CameraTextRow emphasis="status" dotColor={phaseColor} label={statusText} />
              </View>
            </View>
            {orderSortProgress ? (
              <View pointerEvents="box-none" style={{ flexDirection: "row" }}>
                <CameraSessionChip
                  label={t("scan.orderSort.chip", {
                    scanned: orderSortProgress.scannedCount,
                    count: orderSortProgress.expectedCount,
                  })}
                  accessibilityLabel={t("scan.orderSort.chipLabel", {
                    scanned: orderSortProgress.scannedCount,
                    count: orderSortProgress.expectedCount,
                    missing: orderSortProgress.missingCount,
                  })}
                  onPress={() => setOrderSortProgressOpen(true)}
                />
              </View>
            ) : null}
            {showsBinLevels ? (
              <View pointerEvents="box-none" style={{ flexDirection: "row" }}>
                <CameraSessionChip
                  icon={binSummary.needsEmptying > 0 ? "warning" : undefined}
                  label={binSummaryLabel}
                  accessibilityLabel={[
                    t("scan.bins.title"),
                    binSummaryLabel,
                    binSummary.needsEmptying > 0 ? t("scan.bins.needsEmptying", { count: binSummary.needsEmptying }) : null,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  onPress={() => setBinsOpen(true)}
                />
              </View>
            ) : null}
            {showsOpenBuyLine && openBuy ? (
              <ScanBuyChip
                buy={openBuy}
                onPress={isSorterSessionRunning ? explainSorterSessionLock : () => openBuySheet(openBuy)}
                onCancel={
                  intakeCancel.canCancel
                    ? isSorterSessionRunning
                      ? explainSorterSessionLock
                      : intakeCancel.requestCancel
                    : undefined
                }
                isCancelling={intakeCancel.isCancelling}
              />
            ) : null}
            <TorchBrightness torch={torch} />
            {isCameraTuningOpen ? (
              <CameraTuningPanel
                tuning={cameraTuning}
                onCheckPrinting={
                  isSorterSessionRunning ? undefined : () => router.push("/printing-check")
                }
              />
            ) : null}
            <CameraNoticeStack notices={notices} />
          </View>

          {showsScanSidePanel ? null : showsTabletPortraitControls ? (
            <TabBottomSafeAreaView
              pointerEvents="box-none"
              style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
            >
              <View
                pointerEvents="box-none"
                style={{
                  paddingHorizontal: REGULAR_WIDTH_GUTTER,
                  paddingTop: SPACING.xl,
                  paddingBottom: SPACING.lg,
                  gap: SPACING.md,
                }}
              >
                {emergencyStopButton}
                <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "flex-end", gap: SPACING.lg }}>
                  <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0 }}>
                    {scanResultPanel}
                  </View>
                  <View pointerEvents="box-none" style={{ width: SCAN_TABLET_CONTROLS_WIDTH, gap: SPACING.md }}>
                    {scanSessionBar ? (
                      <View pointerEvents="box-none" style={{ alignItems: "flex-start" }}>
                        {scanSessionBar}
                      </View>
                    ) : null}
                    {renderShutterRow(null)}
                  </View>
                </View>
              </View>
            </TabBottomSafeAreaView>
          ) : (
            <TabBottomSafeAreaView
              pointerEvents="box-none"
              style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
            >
              <View
                pointerEvents="box-none"
                style={{
                  paddingHorizontal: SCREEN_GUTTER,
                  paddingTop: SPACING.xl,
                  paddingBottom: SPACING.lg,
                  gap: SPACING.md,
                }}
              >
                {emergencyStopButton}
                {scanResultPanel}
                {renderShutterRow(scanSessionBar)}
              </View>
            </TabBottomSafeAreaView>
          )}
        </CameraColorScope>
      </View>
      {showsScanSidePanel ? (
        <CameraColorScope>
          <TabBottomSafeAreaView style={{ width: SCAN_TABLET_SIDE_PANEL_WIDTH }}>
            <View
              style={{
                flex: 1,
                paddingHorizontal: SPACING.lg,
                paddingTop: SPACING.md,
                paddingBottom: SPACING.lg,
                gap: SPACING.md,
              }}
            >
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: SPACING.md }}>
                {scanSessionBar ? <View style={{ alignItems: "flex-start" }}>{scanSessionBar}</View> : null}
                {scanResultPanel}
              </ScrollView>
              {emergencyStopButton}
              {renderShutterRow(null)}
            </View>
          </TabBottomSafeAreaView>
        </CameraColorScope>
      ) : null}
      <ScanBinsSheet
        visible={binsOpen}
        levels={session.binFillLevels}
        onEmptyBin={emptyBin}
        onClose={() => setBinsOpen(false)}
      />
      <ScanTargetSheet visible={targetSheetOpen} rows={targetRows} onClose={() => setTargetSheetOpen(false)} />
      <ScanTipsSheet visible={tipsOpen && focused} onClose={closeTips} />
      <ScanOptionsSheet
        visible={optionsOpen}
        running={session.isRunning}
        autoFeed={session.autoFeed}
        onAutoFeedChange={session.setAutoFeed}
        allowDuplicates={session.allowDuplicates}
        onAllowDuplicatesChange={session.setAllowDuplicates}
        handScan={session.handScan}
        onHandScanChange={session.setHandScan}
        handScanBins={session.handScanBins}
        onHandScanBinsChange={session.setHandScanBins}
        hasBinPreset={session.hasBinPreset}
        sortsCards={session.sortsCards}
        removeMode={session.removal.isEnabled}
        onRemoveModeChange={changeRemoveMode}
        presetName={presetLabel}
        showPreset={!!collection?.game && presets.length > 0}
        cameraName={selectedCameraIndex >= 0 ? cameraLabel(selectedCameraIndex) : null}
        showCamera={camera.devices.length > 1}
        setName={forcedSetName}
        onShowTips={() => {
          setOptionsOpen(false);
          setTipsOpen(true);
        }}
        onChooseSet={() => {
          setOptionsOpen(false);
          setSetPickerOpen(true);
        }}
        onChoosePreset={() => {
          setOptionsOpen(false);
          setPresetPickerOpen(true);
        }}
        onChooseCamera={() => {
          setOptionsOpen(false);
          setCameraPickerOpen(true);
        }}
        onClose={() => setOptionsOpen(false)}
      />
      <OptionSheet
        visible={conditionPickerOpen}
        title={t("scan.options.condition")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[scanConditionGrade]}
        onSelect={(selectedGrade) => {
          setConditionPickerOpen(false);
          const fields = conditionGrades.fieldsOfGrade(selectedGrade);
          if (fields) session.setScanCondition(fields.condition, fields.cardmarketCondition);
        }}
        onClose={() => setConditionPickerOpen(false)}
      />
      <OptionSheet
        visible={foilPickerOpen}
        title={t("scan.options.foilType")}
        options={[
          { value: NOT_FOIL_OPTION_VALUE, label: t("scan.options.notFoil") },
          ...foilTypes.map((foilType) => ({ value: foilType, label: foilType })),
        ]}
        selected={[session.forcedFoilType ?? NOT_FOIL_OPTION_VALUE]}
        onSelect={(foilType) => {
          setFoilPickerOpen(false);
          session.setForcedFoilType(foilType === NOT_FOIL_OPTION_VALUE ? null : foilType);
        }}
        onClose={() => setFoilPickerOpen(false)}
      />
      {matchLanguageCollection ? (
        <MatchLanguagesSheet
          visible={matchLanguagePickerOpen}
          title={t("scan.options.cardLanguages")}
          description={t("scan.options.cardLanguagesHint")}
          everyLanguageValue={CARD_SEARCH_ALL_LANGUAGES}
          languages={collectionGameLanguages}
          selected={matchLanguageOptionValues(matchLanguageCollection)}
          onToggle={toggleMatchLanguage}
          onClose={() => setMatchLanguagePickerOpen(false)}
        />
      ) : null}
      <ScannerControlsSheet
        visible={controlsOpen}
        running={session.isRunning}
        canEmergencyStop={sorter.isConnected && !emergencyStopped}
        onEmergencyStop={stopSorter}
        canScan={canScanOnce}
        onScanNow={session.scanOnce}
        onFeedOne={session.feedOnce}
        autoFeed={session.autoFeed}
        onClose={() => setControlsOpen(false)}
      />
      <OptionSheet
        visible={removalBinPickerOpen}
        title={t("scan.removal.binPickerTitle")}
        options={removalBinOptions}
        selected={session.removal.removalBinNumber != null ? [String(session.removal.removalBinNumber)] : []}
        onSelect={(binNumber) => {
          setRemovalBinPickerOpen(false);
          session.removal.setRemovalBinNumber(Number(binNumber));
        }}
        onClose={() => setRemovalBinPickerOpen(false)}
      />
      <OptionSheet
        visible={collectionPickerOpen}
        title={t("scan.chooseCollection")}
        options={collections.map((c) => ({ value: c.guid, label: c.name, badge: collectionGameLabel(c, t("collections.everyLanguage")) }))}
        selected={collection ? [collection.guid] : []}
        onSelect={(guid) => {
          setCollectionPickerOpen(false);
          setScanTargetGuid(guid);
        }}
        onClose={() => setCollectionPickerOpen(false)}
        footer={
          <Button
            variant="secondary"
            icon="plus"
            label={t("collections.new")}
            onPress={() => {
              setCollectionPickerOpen(false);
              router.push("/collection-new");
            }}
          />
        }
      />
      <ScanDestinationSheet
        visible={destinationPickerOpen}
        scanDestination={scanDestination}
        offersSortWithRules
        onClose={() => setDestinationPickerOpen(false)}
      />
      <OptionSheet
        visible={presetPickerOpen}
        title={t("rules.presets")}
        options={presetPicker.options}
        selected={presetPicker.selected}
        onSelect={(value) => {
          closePickerAndReturnToOptions(setPresetPickerOpen);
          choosePresetAfterEmptyingBins(value);
        }}
        onClose={() => closePickerAndReturnToOptions(setPresetPickerOpen)}
      />
      <OptionSheet
        visible={cameraPickerOpen}
        title={t("scan.options.camera")}
        options={camera.devices.map((d, index) => ({ value: d.id, label: cameraLabel(index) }))}
        selected={device ? [device.id] : []}
        onSelect={(id) => {
          closePickerAndReturnToOptions(setCameraPickerOpen);
          camera.select(id);
        }}
        onClose={() => closePickerAndReturnToOptions(setCameraPickerOpen)}
      />
      <OptionSheet
        visible={setPickerOpen}
        title={t("scan.options.set")}
        searchPlaceholder={t("scan.options.searchSets")}
        maxVisibleOptions={CARD_SET_PICKER_LIMIT}
        options={[
          { value: ANY_SET_OPTION, label: t("scan.options.anySet") },
          ...(cardSets ?? []).map((cardSet) => ({ value: cardSet.code, label: cardSet.name })),
        ]}
        selected={session.forcedSetCodes.length > 0 ? session.forcedSetCodes : [ANY_SET_OPTION]}
        onSelect={(value) => {
          if (value === ANY_SET_OPTION) {
            closePickerAndReturnToOptions(setSetPickerOpen);
            session.setForcedSetCodes([]);
            return;
          }
          session.setForcedSetCodes(
            session.forcedSetCodes.includes(value)
              ? session.forcedSetCodes.filter((code) => code !== value)
              : [...session.forcedSetCodes, value],
          );
        }}
        onClose={() => closePickerAndReturnToOptions(setSetPickerOpen)}
      />
      <ScanRemovalQueueSheet
        visible={removalQueueOpen}
        removal={session.removal}
        collectionName={collection?.name ?? ""}
        onClose={() => setRemovalQueueOpen(false)}
      />
      <ScanBuySheet
        visible={buySheetOpen && focused}
        buy={openBuy?.guid === buySheetBuy?.guid ? openBuy : buySheetBuy}
        onClose={() => setBuySheetOpen(false)}
        onShowTips={scanBuyTips.open}
      />
      <BusinessTipsSheet topic="scanBuy" visible={scanBuyTips.isOpen} onClose={scanBuyTips.close} />
      {session.binSet && orderSortProgress ? (
        <OrderSortProgressSheet
          visible={orderSortProgressOpen && focused}
          binSet={session.binSet}
          bins={session.binConfigs}
          progress={orderSortProgress}
          isScanRunning={session.isRunning}
          onClose={() => setOrderSortProgressOpen(false)}
        />
      ) : null}
      <OptionSheet
        visible={pileGamePickerOpen}
        title={t("scanPile.game")}
        options={activeGames.map((game) => ({ value: game.key, label: game.name }))}
        selected={scanPile.scope ? [scanPile.scope.gameKey] : []}
        onSelect={(gameKey) => {
          setPileGamePickerOpen(false);
          session.setForcedFoilType(
            sessionFoilTypeForGame(
              session.forcedFoilType,
              games.find((game) => game.key === gameKey)?.foilTypes ?? [],
            ),
          );
          scanPile.setGame(gameKey);
        }}
        onClose={() => setPileGamePickerOpen(false)}
      />
      <OptionSheet
        visible={pileLanguagePickerOpen}
        title={t("scanPile.language")}
        description={t("scanPile.languageDescription")}
        options={[
          { value: CARD_SEARCH_ALL_LANGUAGES, label: t("scanPile.allLanguages") },
          ...pileGameLanguages.map((lang) => ({ value: lang, label: languageName(lang) })),
        ]}
        selected={scanPile.scope ? [scanPile.scope.lang] : []}
        onSelect={(lang) => {
          setPileLanguagePickerOpen(false);
          if (scanPile.scope) scanPile.setScope({ gameKey: scanPile.scope.gameKey, lang });
        }}
        onClose={() => setPileLanguagePickerOpen(false)}
      />
      <SessionScansSheet
        collectionName={collection?.name ?? ""}
        gameKey={scannedGameKey}
        visible={sessionOpen}
        entries={session.feed}
        collectionGuid={inPile ? null : (collection?.guid ?? null)}
        onClose={() => setSessionOpen(false)}
        onOpenCard={(entry) => scannedCardOpener(entry)?.()}
      />
    </View>
  );
}
