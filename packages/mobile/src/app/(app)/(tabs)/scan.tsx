import { useQuery } from "@tanstack/react-query";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { router, useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, StyleSheet, View } from "react-native";
import { TabBottomSafeAreaView } from "@/components/ui/tab-bottom-safe-area-view";
import {
  binSetMode,
  CARD_CONDITIONS,
  collectionGameLabel,
  DEFAULT_CARD_CONDITION,
  bulkJobLabel,
  bulkJobPercent,
  type IntakeLot,
  listScannerControlActions,
} from "@magic-vault/shared";
import {
  Camera,
  type CameraRef,
  useCameraPermission,
  usePhotoOutput,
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
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { usePresetPicker } from "@/features/rules/api/use-preset-picker";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { useLiveFrameSource } from "@/features/scanner/api/use-live-frame-source";
import { useScannerQrWatcher } from "@/features/scanner/api/use-scanner-qr-watcher";
import { useOpenOrderPick } from "@/features/business/api/use-open-order-pick";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useCanStartBuy } from "@/features/business/api/use-can-start-buy";
import { ScanBuySheet } from "@/features/business/components/scan-buy-sheet";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { useScanSession } from "@/features/scanner/api/use-scan-session";
import { useScanDestination } from "@/features/scanner/api/use-scan-destination";
import { ScanDestinationSheet } from "@/features/scanner/components/scan-destination-sheet";
import { useScanResultAnnouncements } from "@/features/scanner/api/use-scan-result-announcements";
import { useScanLiveActivity } from "@/features/scanner/api/use-scan-live-activity";
import { useScanStatusAnnouncements } from "@/features/scanner/api/use-scan-status-announcements";
import { CameraTextRow } from "@/features/scanner/components/camera-text-row";
import { ScanSessionThumbnail } from "@/features/scanner/components/scan-session-thumbnail";
import { BinBadge } from "@/features/scanner/components/bin-badge";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { LiveCardOutline } from "@/features/scanner/components/live-card-outline";
import { ScanOptionsSheet } from "@/features/scanner/components/scan-options-sheet";
import { ScanResultChip } from "@/features/scanner/components/scan-result-chip";
import { ScanRemovalQueueSheet } from "@/features/scanner/components/scan-removal-queue-sheet";
import { ScanTipsSheet } from "@/features/scanner/components/scan-tips-sheet";
import { UnmatchedScanNotice } from "@/features/scanner/components/unmatched-scan-notice";
import { ScannerControlsSheet } from "@/features/scanner/components/scanner-controls-sheet";
import { SessionScansSheet } from "@/features/scanner/components/session-scans-sheet";
import { ShutterButton } from "@/features/scanner/components/shutter-button";
import { captureFrame } from "@/features/scanner/lib/frame";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useAppState } from "@/hooks/use-app-state";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import {
  ANY_SET_OPTION,
  CAPTURE_TARGET_RESOLUTION,
  CARD_SET_PICKER_LIMIT,
  LIVE_DETECTION_PAUSED_PHASES,
  NOT_FOIL_OPTION_VALUE,
  PAUSE_TONES,
  RUNNING_PHASES,
  SCAN_REMOVAL_NOTICE_TONES,
  SCAN_SAVED_STATUS_MS,
} from "@/lib/constants/scanner";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CAMERA_BOTTOM_SCRIM_GRADIENT, CAMERA_TOP_SCRIM_GRADIENT, MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { cardArtSources } from "@/lib/card-art";
import { SCANNER_QR_REPEAT_MS } from "@/lib/constants/phone-camera";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";
import { useIsOnline } from "@/hooks/use-is-online";
import { SCAN_TIPS_SEEN_KEY } from "@/lib/constants/storage-keys";
import type { UnmatchedScanRecovery } from "@/lib/interfaces/scanner";
import { readKv, writeKv } from "@/lib/storage/kv";
import { useOpenStorageLabel } from "@/features/storage/api/use-open-storage-label";

export default function ScanScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const focused = useIsFocused();
  const cameraMounted = useCameraMountReady(focused);
  const appState = useAppState();
  const isOnline = useIsOnline();
  const sorter = useSorter();
  const orgId = useActiveOrgId();
  const { collection, collections, collectionsQuery, setScanTargetGuid } = useScanTarget();
  const { showToast } = useToast();
  const foilTypes = collection?.game?.foilTypes ?? [];
  const { sets: presets, activeSet } = useRulesData();
  const activePreset = activeSet?.isActive ? activeSet : null;
  const activePresetMode = binSetMode(activePreset);
  const presetPicker = usePresetPicker();
  const presetLabel =
    presetPicker.label && activePresetMode !== "rules"
      ? `${presetPicker.label} · ${t(`rules.modes.${activePresetMode}.title`)}`
      : presetPicker.label;
  const [collectionPickerOpen, setCollectionPickerOpen] = useState(false);
  const [destinationPickerOpen, setDestinationPickerOpen] = useState(false);
  const scanDestination = useScanDestination();
  const destinationLabel = sorter.isReady
    ? t("scan.destination.sorterChip")
    : scanDestination.sortsCards
      ? t("scan.destination.sortChip")
      : scanDestination.storageLocation
        ? t("scan.destination.storageChip", { name: scanDestination.storageLocation.name })
        : t("scan.destination.noLocationChip");
  const { format: formatPrice } = usePricing();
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
  const [foilPickerOpen, setFoilPickerOpen] = useState(false);
  const closePickerAndReturnToOptions = (setIsPickerOpen: (isOpen: boolean) => void) => {
    setIsPickerOpen(false);
    setOptionsOpen(true);
  };
  const { data: binSets } = useQuery(binSetsQueryOptions(orgId));
  const permission = useCameraPermission();
  const camera = useCameraChoice();
  const device = camera.device;
  const photoOutput = usePhotoOutput({
    targetResolution: CAPTURE_TARGET_RESOLUTION,
    qualityPrioritization: "speed",
  });
  const capture = useCallback(() => captureFrame(photoOutput), [photoOutput]);
  const session = useScanSession({ capture });
  useScanResultAnnouncements(session.feed);
  const { data: cardSets } = useQuery({
    ...cardSetsQueryOptions(collection?.guid ?? null),
    enabled: !!collection?.guid && (setPickerOpen || session.forcedSetCodes.length > 0),
  });
  const [markFullBinsEmptyFailed, setMarkFullBinsEmptyFailed] = useState(false);
  const markFullBinsEmpty = () => {
    setMarkFullBinsEmptyFailed(false);
    void session.markFullBinsEmpty().then((marked) => setMarkFullBinsEmptyFailed(!marked));
  };
  const emptiesCompletePacks = session.pauseReason === "repack-complete";
  const confirmMarkFullBinsEmpty = () => {
    const claimedBins = emptiesCompletePacks
      ? []
      : session.binConfigs.filter((bin) => bin.claimedStorageLocation != null);
    Alert.alert(
      t("scan.emptyBin.confirmTitle", { bins: session.fullBinNumbers.join(", ") }),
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
          onPress: markFullBinsEmpty,
        },
      ],
    );
  };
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
        retainedSettings.condition !== DEFAULT_CARD_CONDITION
          ? t("scan.retainedSettings.condition", {
              condition: t(`cardDetail.conditions.${retainedSettings.condition}`),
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
  const cameraRef = useRef<CameraRef>(null);
  const torch = useCameraTorch(device, cameraRef);
  const { liveFrameOutput, grabLiveFrame } = useLiveFrameSource(cameraRef);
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
  const lastBin = sorter.isReady ? undefined : session.feed[0]?.binNumber;
  const [tipsOpen, setTipsOpen] = useState(() => readKv(SCAN_TIPS_SEEN_KEY) !== "true");
  const closeTips = () => {
    setTipsOpen(false);
    writeKv(SCAN_TIPS_SEEN_KEY, "true");
  };
  const showsOpenBuyLine = !!openBuy && !!openBuyLabel && !session.removal.isEnabled;
  const isSorterSessionRunning = session.isRunning && !session.handScanActive;
  const showsStartBuyLine =
    !!collection && !openBuy && canStartBuy && !isSorterSessionRunning && !session.removal.isEnabled;
  const scanBuyTips = useBusinessTips(
    "scanBuy",
    (showsOpenBuyLine || showsStartBuyLine) && !tipsOpen && !session.isRunning,
  );
  const [unmatchedRecovery, setUnmatchedRecovery] = useState<UnmatchedScanRecovery | null>(null);
  const [savedCardName, setSavedCardName] = useState<string | null>(null);
  const latestFeedEntry = session.feed[0];
  const handledFeedScanIdRef = useRef(latestFeedEntry?.scanId);
  useEffect(() => {
    if (!latestFeedEntry || latestFeedEntry.scanId === handledFeedScanIdRef.current) return;
    handledFeedScanIdRef.current = latestFeedEntry.scanId;
    if (latestFeedEntry.card) {
      setUnmatchedRecovery(null);
      setSavedCardName(latestFeedEntry.card.name);
      return;
    }
    if (!sorter.isReady && collection) {
      setUnmatchedRecovery({ scanId: latestFeedEntry.scanId, collectionGuid: collection.guid });
    }
  }, [latestFeedEntry, sorter.isReady, collection]);
  useEffect(() => {
    if (!savedCardName) return;
    const timer = setTimeout(() => setSavedCardName(null), SCAN_SAVED_STATUS_MS);
    return () => clearTimeout(timer);
  }, [savedCardName, latestFeedEntry?.scanId]);
  useEffect(() => {
    if (!focused) setUnmatchedRecovery(null);
  }, [focused]);
  const scanModeLabel = sorter.isReady
    ? t("scan.status.modes.sorter")
    : session.removal.isActive
      ? t("scan.status.modes.removing")
      : session.handScanActive
        ? t("scan.status.modes.handScan")
        : t("scan.status.modes.scanOnce");
  const statusText = [
    scanModeLabel,
    savedCardName
      ? t("scan.status.saved", { name: savedCardName })
      : session.phase === "loading-models" && session.modelDownloadPercent != null
        ? t("scan.status.downloadingModels", { percent: session.modelDownloadPercent })
        : t(`scan.phase.${session.phase}`),
    ...(isOnline ? [] : [t("scan.status.offline")]),
  ].join(" · ");
  useScanStatusAnnouncements(session.phase, statusText);
  useScanLiveActivity({
    isActive: session.isRunning && focused,
    phase: session.phase,
    collectionName: collection?.name ?? null,
    sessionCount: session.sessionCount,
    lastCardName: session.feed.find((entry) => entry.card)?.card?.name ?? null,
    lastBinNumber: session.feed[0]?.binNumber ?? null,
  });
  const [sessionOpen, setSessionOpen] = useState(false);
  const lastMatchedFeedEntry = session.feed.find((entry) => entry.card);
  const sessionThumbnailArt = lastMatchedFeedEntry?.card
    ? cardArtSources(lastMatchedFeedEntry.card.image)
    : { imageUrl: session.feed[0]?.capturedImageUrl ?? null, placeholderUrl: null };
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
    scanBuyTips.isOpen ||
    collectionPickerOpen ||
    destinationPickerOpen ||
    presetPickerOpen ||
    cameraPickerOpen ||
    setPickerOpen ||
    optionsOpen ||
    conditionPickerOpen ||
    foilPickerOpen ||
    buySheetOpen ||
    sessionOpen ||
    controlsOpen ||
    removalQueueOpen ||
    removalBinPickerOpen;
  const [isHandScanHeldForSheet, setIsHandScanHeldForSheet] = useState(false);
  const pauseScanSession = session.pause;
  const startScanSession = session.start;
  const holdsHandScanForSheet = isAnySheetOpen && startsHandScanAutomatically && session.isRunning;
  useEffect(() => {
    if (!holdsHandScanForSheet) return;
    setIsHandScanHeldForSheet(true);
    pauseScanSession();
  }, [holdsHandScanForSheet, pauseScanSession]);
  const beginsHandScanNow =
    focused &&
    cameraMounted &&
    startsHandScanAutomatically &&
    session.canStart &&
    !isAnySheetOpen &&
    (session.pauseReason === null || isHandScanHeldForSheet);
  useEffect(() => {
    if (!beginsHandScanNow) return;
    setIsHandScanHeldForSheet(false);
    startScanSession();
  }, [beginsHandScanNow, startScanSession]);
  const explainSorterSessionLock = () => showToast({ message: t("scan.pauseToChange") });
  const canScanOnce = !!collection && !session.modelError && session.phase !== "loading-models";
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

  const notice = session.modelError ? (
    <CameraNotice
      tone="destructive"
      title={t("scan.modelErrorTitle")}
      description={session.modelError}
      actionLabel={t("recovery.retry")}
      onAction={session.retryModelLoad}
    />
  ) : !collection && collectionsQuery.isPending ? null : !collection && collectionsQuery.isError ? (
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
  ) : presetPicker.isError ? (
    <CameraNotice tone="destructive" title={t("rules.activateFailed")} />
  ) : sorter.notice ? (
    <CameraNotice
      tone="warning"
      title={t("sorter.restarted.title")}
      description={t(`sorter.resetReasons.${sorter.notice.reason}`)}
      actionLabel={t("common.dismiss")}
      onAction={sorter.dismissNotice}
    />
  ) : session.controlCardNotice ? (
    <CameraNotice
      key={session.controlCardNotice.noticeId}
      tone="success"
      title={t("scan.controlCards.applied")}
      description={controlCardDescription}
    />
  ) : pauseNotice && emergencyStopped ? (
    <CameraNotice
      tone={PAUSE_TONES["emergency-stop"]}
      title={t("scan.pause.emergency-stop.title")}
      description={t(`scan.pause.emergency-stop.${session.pauseDetail ?? "stopped"}`)}
      actionLabel={resettingSorter ? undefined : t("scan.pause.emergency-stop.reset")}
      onAction={() => void resetSorter()}
    />
  ) : pauseNotice && (session.pauseReason === "bin-full" || emptiesCompletePacks) && markFullBinsEmptyFailed ? (
    <CameraNotice
      tone="destructive"
      title={t("scan.emptyBin.failed")}
      actionLabel={t("recovery.retry")}
      onAction={markFullBinsEmpty}
    />
  ) : pauseNotice && session.pauseReason ? (
    <CameraNotice
      tone={PAUSE_TONES[session.pauseReason]}
      title={t(`scan.pause.${session.pauseReason}.title`)}
      description={t(`scan.pause.${session.pauseReason}.description`, { detail: session.pauseDetail ?? "" })}
      {...((session.pauseReason === "bin-full" || emptiesCompletePacks) && session.fullBinNumbers.length > 0
        ? {
            actionLabel: emptiesCompletePacks ? t("scan.emptyBin.emptyAllAction") : t("scan.emptyBin.action"),
            onAction: confirmMarkFullBinsEmpty,
          }
        : {})}
    />
  ) : unmatchedRecovery ? (
    <UnmatchedScanNotice
      canRetry={!sorterDriven && canScanOnce && !RUNNING_PHASES.includes(session.phase)}
      onRetry={() => {
        setUnmatchedRecovery(null);
        session.scanOnce();
      }}
      onSearchByName={() => {
        const recovery = unmatchedRecovery;
        setUnmatchedRecovery(null);
        if (session.isRunning) session.pause();
        router.push({ pathname: "/unmatched-card", params: { guid: recovery.collectionGuid, scanId: recovery.scanId } });
      }}
      onSkip={() => setUnmatchedRecovery(null)}
    />
  ) : removalNotice ? (
    <CameraNotice
      key={removalNotice.noticeId}
      tone={SCAN_REMOVAL_NOTICE_TONES[removalNotice.kind]}
      title={t(`scan.removal.notice.${removalNotice.kind}`, {
        name: removalNotice.cardName ?? "",
        count: removalNotice.removedCount ?? 0,
      })}
    />
  ) : session.retainedSettingsNotice ? (
    <CameraNotice
      key={session.retainedSettingsNotice.noticeId}
      tone="info"
      title={t("scan.retainedSettings.title")}
      description={retainedSettingsDescription}
      actionLabel={t("scan.retainedSettings.reset")}
      onAction={session.resetScanSettings}
    />
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
      {device ? (
        cameraMounted ? (
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={cameraMounted && appState === "active"}
            outputs={[photoOutput, ...(liveFrameOutput ? [liveFrameOutput] : []), ...scannerQr.outputs]}
            resizeMode="cover"
            enableNativeTapToFocusGesture
            onStarted={torch.onCameraStarted}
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
          isPaused={LIVE_DETECTION_PAUSED_PHASES.includes(session.phase)}
          color={colors.primary}
          onDetection={session.trackLiveCorners}
          onLiveFrame={scannerQr.inspectLiveFrame}
        />
      ) : null}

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
        <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
          <View pointerEvents="box-none" style={{ flex: 1, minWidth: 0, gap: SPACING.sm }}>
            <CameraTextRow
              emphasis="title"
              label={collection ? collection.name : t("scan.chooseCollection")}
              accessibilityLabel={
                collection ? t("scan.scanningInto", { name: collection.name }) : t("scan.chooseCollection")
              }
              onPress={
                isSorterSessionRunning
                  ? explainSorterSessionLock
                  : collections.length === 0 && !collectionsQuery.isPending
                    ? () => router.push("/collection-new")
                    : () => setCollectionPickerOpen(true)
              }
            />
            {collection && !session.removal.isEnabled ? (
              <CameraTextRow
                icon={scanDestination.sortsCards ? "rules" : "storage"}
                label={destinationLabel}
                onPress={
                  sorter.isReady
                    ? undefined
                    : isSorterSessionRunning
                      ? explainSorterSessionLock
                      : () => setDestinationPickerOpen(true)
                }
              />
            ) : null}
            {openBuy && openBuyLabel && showsOpenBuyLine ? (
              <CameraTextRow
                icon="coins"
                label={openBuyLabel}
                onPress={isSorterSessionRunning ? explainSorterSessionLock : () => openBuySheet(openBuy)}
              />
            ) : null}
            {finishedBuy && !openBuy && !session.removal.isEnabled ? (
              <CameraTextRow
                icon="check"
                label={t("bulkJobs.finished.intakeAccept", { name: finishedBuy.customerName })}
                onPress={() => {
                  const guid = finishedBuy.guid;
                  setFinishedBuy(null);
                  router.push({ pathname: "/business/intake/[guid]", params: { guid } });
                }}
              />
            ) : null}
            {collection && showsStartBuyLine ? (
              <CameraTextRow
                icon="plus"
                label={t("scan.buy.start")}
                onPress={() =>
                  router.push({ pathname: "/business/intake-new", params: { collectionGuid: collection.guid } })
                }
              />
            ) : null}
            {showRemovalChip && collection ? (
              <CameraTextRow
                icon="trash"
                dotColor={session.removal.isActive ? colors.destructive : undefined}
                label={t("scan.removal.chip", { collection: collection.name, count: session.removal.entries.length })}
                onPress={() => setRemovalQueueOpen(true)}
              />
            ) : null}
            {session.removal.isEnabled && sorter.isConnected && removalBinLabel ? (
              <CameraTextRow
                icon="sorter"
                label={t("scan.removal.binChip", { bin: removalBinLabel })}
                onPress={() => setRemovalBinPickerOpen(true)}
              />
            ) : null}
          </View>
          <TorchToggle torch={torch} />
          <IconButton
            icon="more"
            variant="camera"
            size={MIN_TOUCH_TARGET}
            accessibilityLabel={t("scan.options.title")}
            onPress={() => setOptionsOpen(true)}
          />
        </View>
        <TorchBrightness torch={torch} />
        {lastBin != null && !session.removal.isActive ? (
          <View pointerEvents="none" style={{ alignItems: "center" }}>
            <BinBadge key={session.feed[0]?.scanId} binNumber={lastBin} />
          </View>
        ) : null}
      </View>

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
            experimental_backgroundImage: CAMERA_BOTTOM_SCRIM_GRADIENT,
          }}
        >
          {notice}
          {sorter.isConnected && !emergencyStopped ? (
            <View pointerEvents="box-none" style={{ flexDirection: "row" }}>
              <Button
                variant="destructive"
                icon="handStop"
                label={t("scan.emergencyStop")}
                accessibilityHint={t("scan.emergencyStopHint")}
                onPress={stopSorter}
              />
            </View>
          ) : null}
          {latestFeedEntry?.card && collection && !session.removal.isActive ? (
            <ScanResultChip
              entry={latestFeedEntry}
              onPress={() =>
                router.push({
                  pathname: "/card/[scanId]",
                  params: { scanId: latestFeedEntry.scanId, guid: collection.guid },
                })
              }
            />
          ) : null}
          <View accessibilityLiveRegion="polite" style={{ alignItems: "center" }}>
            <CameraTextRow emphasis="status" dotColor={phaseColor} label={statusText} />
          </View>
          {collection && !session.removal.isEnabled ? (
            <View pointerEvents="box-none" style={{ flexDirection: "row", justifyContent: "center", gap: SPACING.sm }}>
              <CameraSessionChip
                label={session.scanCondition}
                accessibilityLabel={`${t("scan.options.condition")}: ${t(`cardDetail.conditions.${session.scanCondition}`)}`}
                onPress={() => setConditionPickerOpen(true)}
              />
              {foilTypes.length > 0 ? (
                <CameraSessionChip
                  label={session.forcedFoilType ?? t("scan.options.notFoil")}
                  accessibilityLabel={`${t("scan.options.foilType")}: ${session.forcedFoilType ?? t("scan.options.notFoil")}`}
                  onPress={() => setFoilPickerOpen(true)}
                />
              ) : null}
            </View>
          ) : null}
          <View pointerEvents="box-none" style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
            <View pointerEvents="box-none" style={{ flex: 1, alignItems: "flex-start" }}>
              {session.sessionCount > 0 ? (
                <ScanSessionThumbnail
                  {...sessionThumbnailArt}
                  scanId={lastMatchedFeedEntry?.scanId ?? session.feed[0]?.scanId ?? null}
                  isVisible={focused}
                  count={session.sessionCount}
                  accessibilityLabel={t("scan.sessionChip", { count: session.sessionCount })}
                  onPress={() => setSessionOpen(true)}
                />
              ) : null}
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
                  size={MIN_TOUCH_TARGET}
                  accessibilityLabel={t("scan.controls.open")}
                  onPress={() => setControlsOpen(true)}
                />
              ) : null}
              {collection && !sorter.isConnected && !isSorterSessionRunning ? (
                <IconButton
                  icon="multiCard"
                  variant="camera"
                  size={MIN_TOUCH_TARGET}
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
        </View>
      </TabBottomSafeAreaView>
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
        foilTypes={foilTypes}
        forcedFoilType={session.forcedFoilType}
        onForcedFoilTypeChange={session.setForcedFoilType}
        setName={forcedSetName}
        scanCondition={session.scanCondition}
        onScanConditionChange={session.setScanCondition}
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
        options={CARD_CONDITIONS.map((condition) => ({ value: condition, label: t(`cardDetail.conditions.${condition}`) }))}
        selected={[session.scanCondition]}
        onSelect={(selectedCondition) => {
          setConditionPickerOpen(false);
          const condition = CARD_CONDITIONS.find((candidate) => candidate === selectedCondition);
          if (condition) session.setScanCondition(condition);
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
      <ScannerControlsSheet
        visible={controlsOpen}
        running={session.isRunning}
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
        options={collections.map((c) => ({ value: c.guid, label: c.name, badge: collectionGameLabel(c) }))}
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
          presetPicker.choose(value);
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
      <SessionScansSheet
        visible={sessionOpen}
        entries={session.feed}
        collectionGuid={collection?.guid ?? null}
        onClose={() => setSessionOpen(false)}
      />
    </View>
  );
}
