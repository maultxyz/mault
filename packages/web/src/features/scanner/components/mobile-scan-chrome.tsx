import { Button } from "@/components/ui/button";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { collectionCardsPageQueryOptions } from "@/features/collections/api/collection-cards";
import { useCollections } from "@/features/collections/api/use-collections";
import { usePendingScanSaves } from "@/features/scanner/api/use-pending-scan-saves";
import { useRetryUnmatchedCards } from "@/features/scanner/api/use-retry-unmatched-cards";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { useSessionScans } from "@/features/scanner/api/use-session-scans";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { MobileScanBinsChip } from "@/features/scanner/components/mobile-scan-bins-chip";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { MobileScanPileBar } from "@/features/scanner/components/mobile-scan-pile-bar";
import { MobileScanPileTargetSheet } from "@/features/scanner/components/mobile-scan-pile-target-sheet";
import { toast } from "@/lib/toast";
import { MobileScanBuyChip } from "@/features/business/components/mobile-scan-buy-chip";
import { MobileScanRemovalSheet } from "@/features/scanner/components/mobile-scan-removal-sheet";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { MobileCameraTuningSheet } from "@/features/scanner/components/mobile-camera-tuning-sheet";
import { MobileCameraSheet } from "@/features/scanner/components/mobile-camera-sheet";
import { MobileCollectionSheet } from "@/features/scanner/components/mobile-collection-sheet";
import { MobilePresetSheet } from "@/features/scanner/components/mobile-preset-sheet";
import { MobileScanNotice } from "@/features/scanner/components/mobile-scan-notice";
import { MobileScanNoticeStack } from "@/features/scanner/components/mobile-scan-notice-stack";
import { MobileScanControlsSheet } from "@/features/scanner/components/mobile-scan-controls-sheet";
import { MobileScanResultPanel } from "@/features/scanner/components/mobile-scan-result-panel";
import { MobileScanSessionBar } from "@/features/scanner/components/mobile-scan-session-bar";
import { MobileScanLanguageChip } from "@/features/scanner/components/mobile-scan-language-chip";
import { MobileScanSessionChips } from "@/features/scanner/components/mobile-scan-session-chips";
import { MobileScanOptionsSheet } from "@/features/scanner/components/mobile-scan-options-sheet";
import { MobileScanTargetSheet } from "@/features/scanner/components/mobile-scan-target-sheet";
import { MobileSessionScansSheet } from "@/features/scanner/components/mobile-session-scans-sheet";
import { scannedCardDetailsPath } from "@/features/scanner/lib/scanned-card-details-path";
import { useScanModelDownloads } from "@/features/scanner/api/use-scan-model-downloads";
import { combinedModelDownloadText } from "@/features/scanner/lib/scan-model-downloads";
import { usePriceSource } from "@/hooks/use-price-source";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import {
  MOBILE_SCAN_CHIP_CLASS,
  MOBILE_SCAN_CHROME_RUNNING_STATUSES,
  MOBILE_SCAN_TEXT_ROW_CLASS,
  MOBILE_SCAN_TOP_SCRIM_CLASS,
  collectionCardPath,
  unmatchedCardsPath,
} from "@/lib/constants/scanner";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { MOBILE_SCAN_PILE_PATH } from "@/lib/constants/nav";
import type {
  MobileScanChromeProps,
  MobileScanNoticeItem,
  ScanCardMark,
  SessionScanEntry,
} from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import {
  CARD_SEARCH_ALL_LANGUAGES,
  LANGUAGE_LABELS,
  MARKABLE_SCAN_SAVE_STATES,
  canFixScanInPlace,
  scanPileAlternativeKey,
  summarizeScanSession,
  swappedScanPileCard,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import {
  IconAdjustments,
  IconBulb,
  IconBulbFilled,
  IconSun,
  IconSunOff,
  IconCamera,
  IconChevronRight,
  IconDots,
  IconHandStop,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SecondAttemptActions } from "@/features/scanner/components/second-attempt-actions";
import { secondAttemptHoldText } from "@/features/scanner/lib/second-attempt";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";

export function MobileScanChrome({ chrome }: MobileScanChromeProps) {
  const { t } = useTranslation("scanner");
  const modelDownloads = useScanModelDownloads();
  const navigate = useNavigate();
  const { activeCollection } = useCollections();
  const {
    sessionScanCount,
    correctCard,
    markScannedCard,
    deleteCards,
    sessionScans: sessionScansStore,
  } = useScannedCards();
  const { pendingCount } = usePendingScanSaves();
  const { priceOf } = usePriceSource();
  const { selectedSet } = useBinConfigs();
  const localSessionScans = useSessionScans();
  const retryUnmatched = useRetryUnmatchedCards(activeCollection?.guid ?? "");
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [createCollectionOpen, setCreateCollectionOpen] = useState(false);
  const [collectionsReturnSheet, setCollectionsReturnSheet] = useState<
    "options" | "target" | null
  >(null);
  const [resumesHandScanAfterCollections, setResumesHandScanAfterCollections] =
    useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [camerasOpen, setCamerasOpen] = useState(false);
  const [cameraTuningOpen, setCameraTuningOpen] = useState(false);
  const { zoomRange, focusRange } = useCameraContext();
  const canTuneCamera =
    useFeatureFlag("mobileCameraTools") && chrome.isCameraActive && (!!zoomRange || !!focusRange);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [removalQueueOpen, setRemovalQueueOpen] = useState(false);
  const [alternativesOpenScanId, setAlternativesOpenScanId] = useState<string | null>(
    null,
  );
  const { queuedCount: removalQueuedCount, isRemoveModeActive } = useScanRemoval();
  const scanPile = useScanPile();
  const inPile = chrome.scansIntoPile;
  const [pileTargetOpen, setPileTargetOpen] = useState(false);
  const openPile = () => navigate(MOBILE_SCAN_PILE_PATH);
  const catalogGameKey = (inPile ? scanPile.scope?.gameKey : activeCollection?.game?.key) ?? null;

  const isHostSession = chrome.onStopSession !== null;
  const { data: latestCardsPage } = useQuery({
    ...collectionCardsPageQueryOptions(activeCollection?.guid, ALL_CARDS_QUERY, 0),
    enabled: isHostSession && !!activeCollection && sessionScanCount > 0,
  });
  const sessionScans = useMemo<SessionScanEntry[]>(() => {
    if (!isHostSession) return localSessionScans;
    if (!activeCollection || sessionScanCount === 0) return [];
    return (latestCardsPage?.items ?? []).slice(0, sessionScanCount).map((scan) => ({
      scanId: scan.scanId,
      scannedAt: scan.scannedAt,
      collectionGuid: activeCollection.guid,
      card: scan.card,
      binNumber: scan.binNumber,
      lowConfidence: !!scan.lowConfidenceMatch && !scan.reviewed,
      condition: scan.condition,
      isFoil: scan.isFoil,
      foilType: scan.foilType,
      stamp: scan.stamp,
      alternatives: [],
      saveState: "saved",
    }));
  }, [isHostSession, localSessionScans, activeCollection, sessionScanCount, latestCardsPage]);
  const hasScanTools = useFeatureFlag("mobileScanTools");
  const hasCardMarking = useFeatureFlag("scanCardMarking") && hasScanTools;
  const [isMarkingOpen, setIsMarkingOpen] = useState(false);
  const [dismissedScanId, setDismissedScanId] = useState<string | null>(null);
  const latestScan = sessionScans.find((entry) => entry.saveState !== "removed") ?? null;
  const sessionSummary = useMemo(
    () =>
      summarizeScanSession(
        sessionScans.map((entry) => ({ ...entry, isMatched: !!entry.card })),
        (entry) =>
        entry.card
          ? priceOf(
              entry.card,
              { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp },
              entry.condition,
            )
          : null,
      ),
    [sessionScans, priceOf],
  );

  const sorterDriven = chrome.isReady || chrome.handScanActive;
  const running =
    MOBILE_SCAN_CHROME_RUNNING_STATUSES.includes(chrome.status) ||
    (sorterDriven && (chrome.status === "duplicate" || chrome.status === "no-match"));
  const canShoot = chrome.isCameraActive && !chrome.isAtScanLimit;
  const canHoldHandScan = running && chrome.handScanActive && !chrome.isReady;
  const canChangeCollection = !running || canHoldHandScan;
  const showsEmergencyStop =
    chrome.isConnected &&
    !chrome.isEmergencyStopped &&
    ((running && chrome.isReady) ||
      chrome.isFeeding ||
      chrome.isClearingDevice ||
      chrome.isResettingDevice);
  const openCollections = (returnSheet: "options" | "target" | null) => {
    if (canHoldHandScan) {
      chrome.onPause();
      setResumesHandScanAfterCollections(true);
    }
    setCollectionsReturnSheet(returnSheet);
    setCollectionsOpen(true);
  };
  const changeCollectionsOpen = (open: boolean) => {
    setCollectionsOpen(open);
    if (open) return;
    if (resumesHandScanAfterCollections) {
      setResumesHandScanAfterCollections(false);
      chrome.onResume();
    }
    if (collectionsReturnSheet === "options") setOptionsOpen(true);
    if (collectionsReturnSheet === "target") setTargetOpen(true);
    setCollectionsReturnSheet(null);
  };
  const returnToOptionsAfter =
    (setSheetOpen: (open: boolean) => void) => (open: boolean) => {
      setSheetOpen(open);
      if (!open) setOptionsOpen(true);
    };

  const openScanDetail = (entry: SessionScanEntry) => {
    if (!entry.collectionGuid) {
      openPile();
      return;
    }
    navigate(
      entry.card
        ? collectionCardPath(entry.collectionGuid, entry.scanId)
        : unmatchedCardsPath(entry.collectionGuid),
    );
  };
  const fixScan = (entry: SessionScanEntry) => {
    if (
      entry.card &&
      entry.alternatives.length > 0 &&
      alternativesOpenScanId !== entry.scanId &&
      !entry.lowConfidence
    ) {
      setAlternativesOpenScanId(entry.scanId);
      return;
    }
    openScanDetail(entry);
  };
  const swapToAlternative = (entry: SessionScanEntry, card: PlayingCardWithDistance) => {
    setAlternativesOpenScanId(null);
    if (entry.saveState === "inPile") {
      const pileCard = scanPile.cards.find((candidate) => candidate.scanId === entry.scanId);
      const swapped = pileCard ? swappedScanPileCard(pileCard, scanPileAlternativeKey(card)) : null;
      if (!swapped?.card) return;
      scanPile.replace(entry.scanId, swapped);
      sessionScansStore.update(entry.scanId, {
        card: swapped.card,
        lowConfidence: false,
        alternatives: swapped.alternativeMatches ?? [],
      });
      return;
    }
    correctCard(entry.scanId, card);
  };
  const canMarkScan = (entry: SessionScanEntry) =>
    hasCardMarking &&
    !chrome.isConnected &&
    !isHostSession &&
    (entry.saveState === "inPile" || MARKABLE_SCAN_SAVE_STATES.includes(entry.saveState));
  const markScan = (entry: SessionScanEntry, { condition, foilType }: ScanCardMark) => {
    if (entry.saveState !== "inPile") {
      markScannedCard(entry.scanId, { condition, foilType });
      return;
    }
    const patch = {
      ...(condition && { condition }),
      ...(foilType !== undefined && { isFoil: foilType !== null, foilType: foilType ?? undefined }),
    };
    scanPile.replace(entry.scanId, patch);
    sessionScansStore.update(entry.scanId, patch);
  };
  const undoScan = (entry: SessionScanEntry) => {
    const name = entry.card?.name ?? t("mobileScan.panel.unmatchedTitle");
    if (entry.saveState === "inPile") {
      const removed = scanPile.remove([entry.scanId]);
      sessionScansStore.update(entry.scanId, { saveState: "removed" });
      toast.success(t("scanPile.removed", { name }), {
        action: {
          label: t("scanPile.undo"),
          onClick: () => {
            scanPile.restore(removed);
            sessionScansStore.update(entry.scanId, { saveState: "inPile" });
          },
        },
      });
      return;
    }
    if (!entry.collectionGuid) return;
    deleteCards([entry.scanId], entry.collectionGuid, {
      message:
        chrome.isConnected && entry.binNumber != null
          ? t("mobileScan.panel.removedFromBin", { name, bin: entry.binNumber })
          : t("mobileScan.panel.removed", { name }),
      onHidden: () => sessionScansStore.update(entry.scanId, { saveState: "removed" }),
      onRestored: () => sessionScansStore.update(entry.scanId, { saveState: "saved" }),
    });
  };

  const phaseLabel = (() => {
    if (modelDownloads.length && chrome.status !== "error" && chrome.status !== "paused") {
      return combinedModelDownloadText(t, modelDownloads);
    }
    switch (chrome.status) {
      case "initializing":
      case "requesting-camera":
        return t("scannerOverlay.initializing");
      case "settling":
        return t("scannerOverlay.settling");
      case "searching":
        return chrome.tracksHandScannedCards
          ? t("scannerOverlay.handScanNextCard")
          : t("scannerOverlay.identifyingCard");
      case "paused":
        return t("scannerOverlay.paused");
      case "duplicate":
        return t("mobileScan.feedback.duplicate");
      case "no-match":
        return t("mobileScan.feedback.noMatch");
      case "error":
        return t("mobileScan.phase.error");
      default:
        if (chrome.handScanActive) return t("mobileScan.phase.handScan");
        return sorterDriven ? t("mobileScan.phase.scanning") : t("mobileScan.phase.ready");
    }
  })();
  const scanModeLabel = chrome.isReady
    ? t("mobileScan.statusModes.sorter")
    : isRemoveModeActive
      ? t("mobileScan.statusModes.removing")
      : chrome.handScanActive
        ? t("mobileScan.statusModes.handScan")
        : t("mobileScan.statusModes.scanOnce");
  const statusText = `${scanModeLabel} · ${phaseLabel}`;
  const phaseDotClassName =
    chrome.status === "error"
      ? "bg-destructive"
      : running
        ? "bg-success"
        : chrome.status === "paused" ||
            chrome.status === "initializing" ||
            chrome.status === "requesting-camera"
          ? "bg-warning"
          : null;

  const destination = isRemoveModeActive
    ? t("scanRemoval.queuedCount", { count: removalQueuedCount })
    : chrome.isReady || (chrome.handScanActive && chrome.handScanBins)
      ? selectedSet?.name
      : null;
  const pileLanguage = scanPile.scope
    ? scanPile.scope.lang === CARD_SEARCH_ALL_LANGUAGES
      ? t("scanPile.allLanguages")
      : (LANGUAGE_LABELS[scanPile.scope.lang] ?? scanPile.scope.lang)
    : null;
  const targetSummary = inPile
    ? [scanPile.game?.name, pileLanguage].filter(Boolean).join(" · ")
    : activeCollection
      ? [activeCollection.name, destination].filter(Boolean).join(" · ")
      : t("mobileScan.chooseCollection");
  const hasScanTarget = inPile || !!activeCollection;

  const notices: MobileScanNoticeItem[] = [];
  if (chrome.isEmergencyStopped) {
    notices.push({
      key: "emergency-stop",
      element: (
        <MobileScanNotice
          tone="error"
          title={t("emergencyStop.stoppedTitle")}
          description={t(
            chrome.onStopSession
              ? "emergencyStop.stoppedSessionDescription"
              : "emergencyStop.stoppedDescription",
          )}
          action={
            chrome.onStopSession ? (
              <Button onClick={chrome.onStopSession}>
                {t("mobileScan.controls.stopSession")}
              </Button>
            ) : (
              <Button
                onClick={chrome.onResetAfterEmergencyStop}
                disabled={chrome.isResettingSorter}
              >
                {t("emergencyStop.reset")}
              </Button>
            )
          }
        />
      ),
    });
  }
  if (chrome.isAtScanLimit) {
    notices.push({
      key: "scan-limit",
      element: (
        <MobileScanNotice
          tone="warning"
          title={t("scannerOverlay.dailyLimitReached")}
          action={
            <Button
              variant="secondary"
              nativeButton={false}
              role="link"
              render={<Link to={SETTINGS_PATHS.billing} />}
            >
              {t("scannerOverlay.upgradeButton")}
            </Button>
          }
        />
      ),
    });
  }
  if (!chrome.isCameraActive) {
    notices.push({
      key: "camera-off",
      element: (
        <MobileScanNotice
          title={t("mobileScan.cameraOff")}
          description={chrome.errorMessage || t("mobileScan.cameraOffDescription")}
          action={<Button onClick={chrome.onRetry}>{t("mobileScan.startCamera")}</Button>}
        />
      ),
    });
  } else if (chrome.status === "error") {
    notices.push({
      key: "error",
      element: (
        <MobileScanNotice
          tone="error"
          title={chrome.errorMessage || t("mobileScan.phase.error")}
          action={
            <Button variant="secondary" onClick={chrome.onRetry}>
              {t("mobileScan.retry")}
            </Button>
          }
        />
      ),
    });
  }
  if (chrome.sensorBlockedModule !== null) {
    notices.push({
      key: "sensor-blocked",
      element: (
        <MobileScanNotice
          tone="error"
          title={t("scannerOverlay.sensorBlocked", { module: chrome.sensorBlockedModule })}
          action={
            <Button variant="secondary" onClick={chrome.onResolveSensorBlocked}>
              {t("scannerOverlay.resolveSensorBlocked")}
            </Button>
          }
        />
      ),
    });
  }
  if (chrome.isReady && !chrome.hasCatchAll) {
    notices.push({
      key: "no-catch-all",
      element: <MobileScanNotice tone="warning" title={t("scannerOverlay.noCatchAllBin")} />,
    });
  }

  const shutterLabel = sorterDriven
    ? running
      ? t("mobileScan.pause")
      : t("mobileScan.start")
    : t("mobileScan.scanOnce");

  return (
    <>
      {chrome.heldRepeatCard && (
        <button
          type="button"
          aria-label={t("mobileScan.repeatCard.tapArea", { name: chrome.heldRepeatCard.cardName })}
          onClick={chrome.heldRepeatCard.onAdd}
          className="absolute inset-0 z-30"
        />
      )}
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between">
        <div className={cn("flex flex-col gap-2 px-4 pt-3 pb-6", MOBILE_SCAN_TOP_SCRIM_CLASS)}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={
                hasScanTarget
                  ? t("mobileScan.scanningInto", { name: targetSummary })
                  : t("mobileScan.chooseCollection")
              }
              onClick={() =>
                inPile
                  ? setPileTargetOpen(true)
                  : activeCollection
                    ? setTargetOpen(true)
                    : openCollections(null)
              }
              className={cn(
                MOBILE_SCAN_TEXT_ROW_CLASS,
                "min-h-11 flex-1 font-heading text-base font-semibold",
              )}
            >
              <span className="truncate">{targetSummary}</span>
              <IconChevronRight aria-hidden className="size-4" />
            </button>
            {chrome.torch.isSupported && (
              <button
                type="button"
                aria-label={t("mobileScan.feedback.torch")}
                aria-pressed={chrome.torch.isOn}
                onClick={chrome.torch.toggle}
                className={cn(MOBILE_SCAN_CHIP_CLASS, "shrink-0 justify-center px-0")}
              >
                {chrome.torch.isOn ? (
                  <IconBulbFilled className="size-5" />
                ) : (
                  <IconBulb className="size-5" />
                )}
              </button>
            )}
            {chrome.leds && (
              <button
                type="button"
                aria-label={t("mobileScan.sorterLeds")}
                aria-pressed={chrome.leds.isOn}
                onClick={chrome.leds.toggle}
                className={cn(MOBILE_SCAN_CHIP_CLASS, "shrink-0 justify-center px-0")}
              >
                {chrome.leds.isOn ? (
                  <IconSun className="size-5" />
                ) : (
                  <IconSunOff className="size-5" />
                )}
              </button>
            )}
            <button
              type="button"
              aria-label={t("mobileScan.options")}
              onClick={() => setOptionsOpen(true)}
              className={cn(MOBILE_SCAN_CHIP_CLASS, "shrink-0 justify-center px-0")}
            >
              <IconDots className="size-5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasScanTarget && !isRemoveModeActive && <MobileScanSessionChips gameFoilTypes={inPile ? (scanPile.game?.foilTypes ?? null) : undefined} />}
            {hasScanTarget && !isRemoveModeActive && !inPile && <MobileScanLanguageChip />}
            <span
              role="status"
              aria-live="polite"
              className={cn(
                MOBILE_SCAN_TEXT_ROW_CLASS,
                "pointer-events-none min-w-28 flex-1 justify-end text-right text-xs font-medium",
              )}
            >
              {phaseDotClassName && (
                <span
                  aria-hidden
                  className={cn("size-2 shrink-0 rounded-full", phaseDotClassName)}
                />
              )}
              <span className="line-clamp-2">{statusText}</span>
            </span>
          </div>
          {activeCollection && !inPile && (
            <MobileScanBuyChip
              collectionGuid={activeCollection.guid}
              isRemoveModeActive={isRemoveModeActive}
            />
          )}
          {hasScanTools && !inPile && !isRemoveModeActive && (chrome.isReady || (chrome.handScanActive && chrome.handScanBins)) && (
            <MobileScanBinsChip />
          )}
          <div role="status" aria-live="polite">
            <MobileScanNoticeStack notices={notices} />
          </div>
        </div>

        <div className="flex flex-col gap-3 px-4 pt-6 pb-[calc(var(--mobile-nav-space,0px)+1rem)]">
          {chrome.heldRepeatCard && (
            <div
              role="status"
              className="pointer-events-auto flex flex-col gap-2 rounded-card bg-card p-3 text-sm text-foreground shadow-popover ring-1 ring-border"
            >
              <p className="font-medium">
                {t("mobileScan.repeatCard.title", { name: chrome.heldRepeatCard.cardName })}
              </p>
              <p className="text-foreground/70">{t("mobileScan.repeatCard.description")}</p>
              <div className="flex">
                <Button variant="secondary" onClick={chrome.heldRepeatCard.onAdd}>
                  {t("mobileScan.repeatCard.action")}
                </Button>
              </div>
            </div>
          )}
          {chrome.secondAttemptHold && (
            <div
              role="alert"
              className="pointer-events-auto flex flex-col gap-2 rounded-card bg-card p-3 text-sm text-foreground shadow-popover ring-1 ring-border"
            >
              <p>{secondAttemptHoldText(t, chrome.secondAttemptHold)}</p>
              <div className="flex flex-wrap gap-1.5">
                <SecondAttemptActions {...chrome.secondAttemptHold} />
              </div>
            </div>
          )}
          {showsEmergencyStop && (
            <div className="flex">
              <Button
                variant="destructive"
                className="pointer-events-auto"
                onClick={chrome.onEmergencyStop}
              >
                <IconHandStop />
                {t("emergencyStop.stop")}
              </Button>
            </div>
          )}
          <div role="status" aria-live="polite">
            {latestScan && hasScanTarget && !isRemoveModeActive && latestScan.scanId !== dismissedScanId && (
              <MobileScanResultPanel
                key={latestScan.scanId}
                entry={latestScan}
                gameFoilTypes={inPile ? (scanPile.game?.foilTypes ?? null) : undefined}
                canRetry={!!activeCollection && !retryUnmatched.isRetrying}
                canChange={canFixScanInPlace(latestScan.saveState)}
                showsAlternatives={
                  latestScan.lowConfidence || alternativesOpenScanId === latestScan.scanId
                }
                isSwapping={false}
                onFix={() => fixScan(latestScan)}
                onUndo={() => undoScan(latestScan)}
                onRetry={() => void retryUnmatched.start([latestScan.scanId])}
                onPickAlternative={(card) => swapToAlternative(latestScan, card)}
                onDismiss={() => setDismissedScanId(latestScan.scanId)}
                cardDetailsPath={scannedCardDetailsPath(latestScan, catalogGameKey)}
                marking={
                  canMarkScan(latestScan)
                    ? {
                        isOpen: isMarkingOpen,
                        onOpenChange: setIsMarkingOpen,
                        onMark: (mark) => markScan(latestScan, mark),
                      }
                    : undefined
                }
              />
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center justify-start">
              {inPile ? (
                <MobileScanPileBar count={scanPile.cards.length} onOpen={openPile} />
              ) : (sessionSummary.count > 0 || pendingCount > 0) && (
                <MobileScanSessionBar
                  summary={sessionSummary}
                  waitingToUploadCount={pendingCount}
                  onOpen={() => setSessionOpen(true)}
                />
              )}
            </div>
            <button
              type="button"
              disabled={chrome.isEmergencyStopped || (sorterDriven && running ? false : !canShoot)}
              aria-label={shutterLabel}
              aria-pressed={sorterDriven ? running : undefined}
              onClick={
                sorterDriven ? (running ? chrome.onPause : chrome.onResume) : chrome.onScanOnce
              }
              className={cn(
                "pointer-events-auto flex size-16 shrink-0 items-center justify-center rounded-full text-white transition-transform active:scale-95 disabled:opacity-50 motion-reduce:active:scale-100 [&_svg]:size-6",
                sorterDriven && running ? "bg-destructive" : "bg-primary",
              )}
            >
              {sorterDriven ? (
                running ? (
                  <IconPlayerPauseFilled />
                ) : (
                  <IconPlayerPlayFilled />
                )
              ) : (
                <IconCamera />
              )}
            </button>
            <div className="flex flex-1 items-center justify-end">
              {chrome.isConnected && (
                <button
                  type="button"
                  aria-label={t("mobileScan.controls.open")}
                  onClick={() => setControlsOpen(true)}
                  className={cn(MOBILE_SCAN_CHIP_CLASS, "justify-center px-0")}
                >
                  <IconAdjustments className="size-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <MobileCollectionSheet
        open={collectionsOpen}
        onOpenChange={changeCollectionsOpen}
        onCreateCollection={() => {
          changeCollectionsOpen(false);
          setCreateCollectionOpen(true);
        }}
      />
      <CreateCollectionDialog open={createCollectionOpen} onOpenChange={setCreateCollectionOpen} />
      <MobileScanPileTargetSheet
        open={pileTargetOpen}
        onOpenChange={setPileTargetOpen}
        scanPile={scanPile}
        onOpenPile={openPile}
      />
      <MobileScanTargetSheet
        open={targetOpen}
        onOpenChange={setTargetOpen}
        canChangeCollection={canChangeCollection}
        isRunning={running}
        onChooseCollection={() => {
          setTargetOpen(false);
          openCollections("target");
        }}
        onOpenRemovalQueue={() => {
          setTargetOpen(false);
          setRemovalQueueOpen(true);
        }}
      />
      <MobileScanOptionsSheet
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        chrome={chrome}
        isRunning={running}
        onChooseCollection={() => {
          setOptionsOpen(false);
          openCollections("options");
        }}
        onChoosePreset={() => {
          setOptionsOpen(false);
          setPresetsOpen(true);
        }}
        onChooseCamera={() => {
          setOptionsOpen(false);
          setCamerasOpen(true);
        }}
        onTuneCamera={
          canTuneCamera
            ? () => {
                setOptionsOpen(false);
                setCameraTuningOpen(true);
              }
            : null
        }
      />
      <MobileCameraTuningSheet
        open={cameraTuningOpen}
        onOpenChange={returnToOptionsAfter(setCameraTuningOpen)}
        canCheckPrinting={!running}
      />
      <MobilePresetSheet open={presetsOpen} onOpenChange={returnToOptionsAfter(setPresetsOpen)} />
      <MobileCameraSheet
        open={camerasOpen}
        onOpenChange={returnToOptionsAfter(setCamerasOpen)}
        chrome={chrome}
      />
      <MobileScanControlsSheet
        open={controlsOpen}
        onOpenChange={setControlsOpen}
        chrome={chrome}
        canEmergencyStop={showsEmergencyStop}
      />
      <MobileScanRemovalSheet open={removalQueueOpen} onOpenChange={setRemovalQueueOpen} />
      <MobileSessionScansSheet
        open={sessionOpen}
        onOpenChange={setSessionOpen}
        collectionGuid={activeCollection?.guid}
        catalogGameKey={catalogGameKey}
        entries={sessionScans}
        collectionName={activeCollection?.name ?? ""}
      />
    </>
  );
}
