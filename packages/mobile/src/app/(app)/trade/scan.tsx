import { useKeepAwake } from "expo-keep-awake";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, type CameraRef, useCameraPermission } from "react-native-vision-camera";
import {
  formatPrice,
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  inPersonTradeBalance,
  inPersonTradeGivenCopySubtitle,
  type InPersonTradeSide,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useAutomaticCardScan } from "@/features/scanner/api/use-automatic-card-scan";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { useCameraTuning } from "@/features/scanner/api/use-camera-tuning";
import { useCardScanFeedback } from "@/features/scanner/api/use-card-scan-feedback";
import { useScanCapture } from "@/features/scanner/api/use-scan-capture";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { CameraChip } from "@/features/scanner/components/camera-chip";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { CameraPickerToggle } from "@/features/scanner/components/camera-picker-toggle";
import { CameraTuningPanel } from "@/features/scanner/components/camera-tuning-panel";
import { CameraTuningToggle } from "@/features/scanner/components/camera-tuning-toggle";
import { LiveCardOutline } from "@/features/scanner/components/live-card-outline";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { useScanModelsReady } from "@/features/storage/api/use-scan-models-ready";
import { useTradeDraft } from "@/features/trade-offers/api/use-trade-draft";
import { useInPersonTradeDraft } from "@/features/trade-offers/api/use-in-person-trade-draft";
import { useInPersonTradeQuote } from "@/features/trade-offers/api/use-in-person-trade-quote";
import { useInPersonTradeScan } from "@/features/trade-offers/api/use-in-person-trade-scan";
import { useTradeScanningEnabled } from "@/features/trade-offers/api/use-trade-scanning-enabled";
import { toOfferedTradeCard } from "@/features/trade-offers/lib/offered-card";
import { addOfferedCard, undoOfferedCard } from "@/features/trade-offers/lib/trade-draft";
import { useAppState } from "@/hooks/use-app-state";
import { useTheme } from "@/hooks/use-theme";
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
  const cameraTuning = useCameraTuning(device, cameraRef);
  const [isCameraTuningOpen, setIsCameraTuningOpen] = useState(false);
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
  const scanCapture = useScanCapture(cameraRef);
  const giveFeedback = useCardScanFeedback();
  const { areModelsReady: modelsReady, haveModelsFailed: modelError, retryModels } = useScanModelsReady();
  const [notice, setNotice] = useState<TradeScanNotice | null>(null);
  const noticeId = useRef(0);
  const active = cameraMounted && appState === "active" && permission.hasPermission && !!device;
  const canScan = active && modelsReady && !!collection;
  const offeredCount = draft.offered.reduce((sum, card) => sum + card.quantity, 0);

  const showNotice = (next: Omit<TradeScanNotice, "noticeId">) => {
    noticeId.current += 1;
    setNotice({ ...next, noticeId: noticeId.current });
    giveFeedback(next.kind === "added");
  };

  const inPersonScan = useInPersonTradeScan({ collection, showNotice });

  const { isIdentifying, trackLiveCorners, holdStillProgress, scanAgain } = useAutomaticCardScan({
    collection,
    scanCapture,
    isActive: canScan,
    captureContext: () => (choosesSide ? side : "get"),
    onFailed: () => showNotice({ kind: "failed" }),
    onIdentified: async ({ card, matched }, scannedSide) => {
      if (card && scansForInPersonTrade) {
        await inPersonScan.addScannedCard(card, matched, scannedSide === "give" ? "give" : "get");
        return;
      }
      const offered = card && collection ? toOfferedTradeCard(card, collection, {}) : null;
      if (!card || !offered) {
        showNotice({ kind: "no-match" });
        return;
      }
      const result = addOfferedCard(offered);
      showNotice(
        result.isAdded
          ? { kind: "added", cardName: card.name, undo: () => undoOfferedCard(offered) }
          : { kind: "limit-reached", limit: result.limit },
      );
    },
  });

  const noticeTitle = (current: TradeScanNotice) => {
    const name = current.cardName ?? "";
    switch (current.kind) {
      case "added":
        if (current.side === "give") return t("tradeOffers.inPerson.scanAddedGiven", { name });
        return t(current.side === "get" ? "tradeOffers.inPerson.scanAdded" : "trade.added", { name });
      case "not-owned":
        return t("tradeOffers.inPerson.scanNotOwned", { name });
      case "limit-reached":
        return t("tradeOffers.inPerson.cardLimitReached", {
          count: current.limit ?? IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
        });
      case "no-match":
        return t("trade.scanNoMatch");
      case "failed":
        return t("trade.scanFailed");
    }
  };
  const noticeAction = ({ kind, undo }: TradeScanNotice) => {
    if (undo) {
      return {
        actionLabel: t("tradeOffers.inPerson.scanUndo"),
        onAction: () => {
          undo();
          setNotice(null);
        },
      };
    }
    if (kind === "no-match" || kind === "failed") return { actionLabel: t("trade.scanAgain"), onAction: scanAgain };
    return {};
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
              outputs={[scanCapture.photoOutput, ...(scanCapture.liveFrameOutput ? [scanCapture.liveFrameOutput] : [])]}
              resizeMode="cover"
              orientationSource="interface"
              zoom={cameraTuning.appliedZoom}
              enableNativeTapToFocusGesture={!cameraTuning.isFocusLocked}
              onStarted={() => {
                torch.onCameraStarted();
                cameraTuning.onCameraStarted();
              }}
            />
          ) : null}
          <LiveCardOutline
            grabLiveFrame={scanCapture.grabLiveFrame}
            isActive={canScan}
            isPaused={false}
            color={colors.primary}
            holdStillProgress={holdStillProgress}
            isIdentifying={isIdentifying}
            onDetection={trackLiveCorners}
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
          <CameraTuningToggle
            tuning={cameraTuning}
            isOpen={isCameraTuningOpen}
            onToggle={() => setIsCameraTuningOpen((isOpen) => !isOpen)}
          />
          <CameraPickerToggle camera={camera} />
          <TorchToggle torch={torch} />
        </View>
        <TorchBrightness torch={torch} />
        {isCameraTuningOpen ? <CameraTuningPanel tuning={cameraTuning} /> : null}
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
            {...noticeAction(notice)}
          />
        ) : (
          <AppText size="xs" style={{ color: colors.onCamera, textAlign: "center" }}>
            {modelsReady ? scanHint : t("storage.pickList.scan.loadingModels")}
          </AppText>
        )}
        <Button variant="secondary" label={t("trade.done")} onPress={() => router.back()} />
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
