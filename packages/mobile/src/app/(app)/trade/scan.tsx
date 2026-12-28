import { useQuery } from "@tanstack/react-query";
import { useKeepAwake } from "expo-keep-awake";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, type CameraRef, useCameraPermission, usePhotoOutput } from "react-native-vision-camera";
import {
  formatPrice,
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  inPersonTradeBalance,
  inPersonTradeGivenCopySubtitle,
  type InPersonTradeSide,
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_MATCHES_NEEDED,
  DEFAULT_SCAN_REGION,
  OCR_REGIONS_BY_GAME_KEY,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { CameraChip } from "@/features/scanner/components/camera-chip";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { ScanRegionOverlay } from "@/features/scanner/components/scan-region-overlay";
import { ShutterButton } from "@/features/scanner/components/shutter-button";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { captureFrame } from "@/features/scanner/lib/frame";
import { identifyCard } from "@/features/scanner/lib/identify";
import { useScanModelsReady } from "@/features/storage/api/use-scan-models-ready";
import { useTradeDraft } from "@/features/trade-offers/api/use-trade-draft";
import { useInPersonTradeDraft } from "@/features/trade-offers/api/use-in-person-trade-draft";
import { useInPersonTradeQuote } from "@/features/trade-offers/api/use-in-person-trade-quote";
import { useInPersonTradeScan } from "@/features/trade-offers/api/use-in-person-trade-scan";
import { useTradeScanningEnabled } from "@/features/trade-offers/api/use-trade-scanning-enabled";
import { toOfferedTradeCard } from "@/features/trade-offers/lib/offered-card";
import { addOfferedCard } from "@/features/trade-offers/lib/trade-draft";
import { useAppState } from "@/hooks/use-app-state";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_ASPECT_RATIO, CAPTURE_TARGET_RESOLUTION } from "@/lib/constants/scanner";
import { TRADE_SCAN_NOTICE_TONES, TRADE_SCAN_TARGET_IN_PERSON } from "@/lib/constants/trade";
import { RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { TradeScanNotice } from "@/lib/interfaces/trade";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";

export default function TradeScanScreen() {
  useKeepAwake();
  const { t } = useTranslation();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const cameraMounted = useCameraMountReady(focused);
  const appState = useAppState();
  const permission = useCameraPermission();
  const camera = useCameraChoice();
  const cameraRef = useRef<CameraRef>(null);
  const device = camera.device;
  const torch = useCameraTorch(device, cameraRef);
  const orgId = useActiveOrgId();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const scanTarget = useScanTarget();
  const draft = useTradeDraft();
  const params = useLocalSearchParams<{ target?: string; collectionGuid?: string; side?: string }>();
  const scansForInPersonTrade = params.target === TRADE_SCAN_TARGET_IN_PERSON;
  const isTradeScanningEnabled = useTradeScanningEnabled();
  const choosesSide = scansForInPersonTrade && isTradeScanningEnabled;
  const [side, setSide] = useState<InPersonTradeSide>(params.side === "give" ? "give" : "get");
  const inPersonDraft = useInPersonTradeDraft();
  const inPersonReceivedCount = inPersonDraft.received.reduce((sum, card) => sum + card.quantity, 0);
  const { quote } = useInPersonTradeQuote(inPersonDraft);
  const inPersonBalance = choosesSide && quote.data ? inPersonTradeBalance(quote.data, null) : null;
  const [collectionGuid, setCollectionGuid] = useState<string | null>(params.collectionGuid ?? null);
  const [pickingCollection, setPickingCollection] = useState(false);
  const collection =
    scanTarget.collections.find((candidate) => candidate.guid === collectionGuid) ?? scanTarget.collection;
  const photoOutput = usePhotoOutput({ targetResolution: CAPTURE_TARGET_RESOLUTION, qualityPrioritization: "speed" });
  const [frameAspect, setFrameAspect] = useState(CAMERA_ASPECT_RATIO);
  const { areModelsReady: modelsReady, haveModelsFailed: modelError, retryModels } = useScanModelsReady();
  const [isIdentifying, setIsIdentifying] = useState(false);
  const [notice, setNotice] = useState<TradeScanNotice | null>(null);
  const noticeId = useRef(0);
  const active = cameraMounted && appState === "active" && permission.hasPermission && !!device;
  const offeredCount = draft.offered.reduce((sum, card) => sum + card.quantity, 0);

  const capture = useCallback(async () => {
    const frame = await captureFrame(photoOutput);
    const { width, height } = frame.pixels;
    if (width > 0 && height > 0) setFrameAspect(Math.min(width, height) / Math.max(width, height));
    return frame;
  }, [photoOutput]);

  const showNotice = (next: Omit<TradeScanNotice, "noticeId">) => {
    noticeId.current += 1;
    setNotice({ ...next, noticeId: noticeId.current });
  };

  const inPersonScan = useInPersonTradeScan({ collection, showNotice });

  const scan = async () => {
    if (!collection) return;
    const gameKey = collection.game?.key ?? "";
    setIsIdentifying(true);
    try {
      const outcome = await identifyCard(
        capture,
        {
          scope: { collectionGuid: collection.guid },
          matchesNeeded: DEFAULT_MATCHES_NEEDED,
          checkBothOrientations: DEFAULT_CHECK_BOTH_ORIENTATIONS,
          preferredOrientation: "upright",
          ocrMode: scanOcrMode(
            orgSettings,
            (OCR_REGIONS_BY_GAME_KEY[gameKey]?.length ?? 0) > 0,
            readsPrintedLanguageEveryScan(collection, gameKey),
          ),
          gameKey: gameKey || null,
        },
        DEFAULT_SCAN_REGION,
      );
      if (outcome.card && scansForInPersonTrade) {
        await inPersonScan.addScannedCard(outcome.card, outcome.matched, choosesSide ? side : "get");
        return;
      }
      const offered = outcome.card ? toOfferedTradeCard(outcome.card, collection, {}) : null;
      if (!outcome.card || !offered) {
        showNotice({ kind: "no-match" });
        return;
      }
      addOfferedCard(offered);
      showNotice({ kind: "added", cardName: outcome.card.name });
    } catch {
      showNotice({ kind: "failed" });
    } finally {
      setIsIdentifying(false);
    }
  };

  const noticeTitle = (current: TradeScanNotice) => {
    const name = current.cardName ?? "";
    switch (current.kind) {
      case "added":
        if (current.side === "give") return t("tradeOffers.inPerson.scanAddedGiven", { name });
        return t(current.side === "get" ? "tradeOffers.inPerson.scanAdded" : "trade.added", { name });
      case "not-owned":
        return t("tradeOffers.inPerson.scanNotOwned", { name });
      case "limit-reached":
        return t("tradeOffers.inPerson.cardLimitReached", { count: IN_PERSON_TRADE_RECEIVED_CARDS_MAX });
      case "no-match":
        return t("trade.scanNoMatch");
      case "failed":
        return t("trade.scanFailed");
    }
  };
  const undoNotice = (current: TradeScanNotice) => {
    current.undo?.();
    setNotice(null);
  };
  const scanHint = !scansForInPersonTrade
    ? t("trade.scanHint")
    : t(choosesSide && side === "give" ? "tradeOffers.inPerson.scanGiveHint" : "tradeOffers.inPerson.scanHint");

  return (
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
      {focused ? <StatusBar style="light" /> : null}
      {!permission.hasPermission ? (
        <CameraEmptyStateFrame>
          <CameraPermissionEmptyState
            canRequestPermission={permission.canRequestPermission}
            onRequestPermission={() => void permission.requestPermission()}
          />
        </CameraEmptyStateFrame>
      ) : device ? (
        <>
          {cameraMounted ? (
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={active}
              outputs={[photoOutput]}
              resizeMode="cover"
              orientationSource="interface"
              enableNativeTapToFocusGesture
              onStarted={torch.onCameraStarted}
            />
          ) : null}
          <ScanRegionOverlay
            region={DEFAULT_SCAN_REGION}
            frameAspect={frameAspect}
            strokeColor={isIdentifying ? colors.success : colors.onCamera}
          />
        </>
      ) : (
        <CameraEmptyStateFrame>
          <EmptyState icon="camera" title={t("scan.noCamera")} />
        </CameraEmptyStateFrame>
      )}

      <View
        pointerEvents="box-none"
        style={{ paddingTop: insets.top + SPACING.md, paddingHorizontal: SCREEN_GUTTER, gap: SPACING.sm }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
            <CameraChip
              icon="collections"
              label={collection?.name ?? t("trade.pickCollection")}
              onPress={scansForInPersonTrade ? undefined : () => setPickingCollection(true)}
            />
          </View>
          {choosesSide ? null : (
            <CameraChip
              dotColor={(scansForInPersonTrade ? inPersonReceivedCount : offeredCount) > 0 ? colors.success : colors.warning}
              label={
                scansForInPersonTrade
                  ? t("tradeOffers.inPerson.scannedCount", { count: inPersonReceivedCount })
                  : t("trade.givingCount", { count: offeredCount })
              }
            />
          )}
          <TorchToggle torch={torch} />
        </View>
        <TorchBrightness torch={torch} />
        {choosesSide ? (
          <CameraColorScope>
            <View style={{ padding: SPACING.xs, borderRadius: RADIUS.lg, backgroundColor: colors.cameraScrim }}>
              <SegmentedControl<InPersonTradeSide>
                options={[
                  { value: "give", label: t("tradeOffers.inPerson.giveTitle", { count: inPersonDraft.given.length }) },
                  { value: "get", label: t("tradeOffers.inPerson.getTitle", { count: inPersonReceivedCount }) },
                ]}
                value={side}
                onChange={(next) => {
                  setSide(next);
                  setNotice(null);
                }}
              />
            </View>
          </CameraColorScope>
        ) : null}
        {inPersonBalance && quote.data ? (
          <View style={{ alignItems: "center" }}>
            <CameraChip
              label={t("tradeOffers.inPerson.scanTotals", {
                give: formatPrice(inPersonBalance.giveValue, quote.data.priceSource),
                get: formatPrice(inPersonBalance.getValue, quote.data.priceSource),
              })}
            />
          </View>
        ) : null}
      </View>

      <View
        style={{
          position: "absolute",
          left: SCREEN_GUTTER,
          right: SCREEN_GUTTER,
          bottom: insets.bottom + SPACING.lg,
          gap: SPACING.md,
        }}
      >
        {modelError ? (
          <CameraNotice
            tone="destructive"
            title={t("scan.modelErrorTitle")}
            description={t("recovery.scannerNotReady")}
            actionLabel={t("recovery.retry")}
            onAction={retryModels}
          />
        ) : notice ? (
          <CameraNotice
            key={notice.noticeId}
            tone={notice.isUnsureMatch ? "warning" : TRADE_SCAN_NOTICE_TONES[notice.kind]}
            title={noticeTitle(notice)}
            description={notice.isUnsureMatch ? t("tradeOffers.inPerson.scanUnsure") : undefined}
            actionLabel={notice.undo ? t("tradeOffers.inPerson.scanUndo") : undefined}
            onAction={notice.undo ? () => undoNotice(notice) : undefined}
          />
        ) : (
          <AppText size="xs" style={{ color: colors.onCamera, textAlign: "center" }}>
            {modelsReady ? scanHint : t("storage.pickList.scan.loadingModels")}
          </AppText>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
          <Button style={{ flex: 1 }} variant="secondary" label={t("trade.done")} onPress={() => router.back()} />
          <ShutterButton
            running={isIdentifying}
            icon="camera"
            label={t("trade.scanButton")}
            disabled={!active || !modelsReady || modelError || isIdentifying || !collection}
            onPress={() => void scan()}
          />
        </View>
      </View>
      <OptionSheet
        visible={pickingCollection}
        title={t("trade.scanCollectionLabel")}
        options={scanTarget.collections.map((candidate) => ({
          value: candidate.guid,
          label: candidate.name,
          badge: candidate.game?.name,
        }))}
        selected={collection ? [collection.guid] : []}
        onSelect={(guid) => {
          setCollectionGuid(guid);
          setPickingCollection(false);
        }}
        onClose={() => setPickingCollection(false)}
      />
      <OptionSheet
        visible={inPersonScan.copyChoices.length > 0}
        title={t("tradeOffers.inPerson.chooseCopyTitle")}
        description={t("tradeOffers.inPerson.chooseCopyDescription")}
        options={inPersonScan.copyChoices.map((copy) => ({
          value: copy.scanId,
          label: inPersonTradeGivenCopySubtitle(copy, t("trade.foil")),
          description: t("tradeOffers.inPerson.copiesOwned", { count: copy.copyCount }),
        }))}
        selected={[]}
        onSelect={inPersonScan.chooseCopy}
        onClose={inPersonScan.cancelCopyChoice}
      />
    </View>
  );
}
