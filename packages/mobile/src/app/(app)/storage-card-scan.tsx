import { useKeepAwake } from "expo-keep-awake";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, type CameraRef, useCameraPermission } from "react-native-vision-camera";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { useCameraTuning } from "@/features/scanner/api/use-camera-tuning";
import { useScanCapture } from "@/features/scanner/api/use-scan-capture";
import { CameraPickerToggle } from "@/features/scanner/components/camera-picker-toggle";
import { CameraTuningPanel } from "@/features/scanner/components/camera-tuning-panel";
import { CameraTuningToggle } from "@/features/scanner/components/camera-tuning-toggle";
import { LiveCardOutline } from "@/features/scanner/components/live-card-outline";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { CameraChip } from "@/features/scanner/components/camera-chip";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { useScanModelsReady } from "@/features/storage/api/use-scan-models-ready";
import { usePickWalk } from "@/features/business/api/use-pick-walk";
import { pickWalkSpotLabel } from "@/features/business/lib/pick-walk-labels";
import { useCardCheckScan } from "@/features/storage/api/use-card-check-scan";
import { useStoragePickList } from "@/features/storage/api/use-storage-pick-list";
import { useStorageVerify } from "@/features/storage/api/use-storage-verify";
import { useAppState } from "@/hooks/use-app-state";
import { useTheme } from "@/hooks/use-theme";
import { CARD_SCAN_NOTICE_TONES } from "@/lib/constants/scanner";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CardScanNotice, ScanCheckSource } from "@/lib/interfaces/storage";
import { PICK_WALK_ORDERS_SEPARATOR } from "@/lib/constants/business";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";

export default function StorageCardScanScreen() {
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
  const scanCapture = useScanCapture(cameraRef);
  const { verifyGuid, pickOrders } = useLocalSearchParams<{ verifyGuid?: string; pickOrders?: string }>();
  const isVerifying = !!verifyGuid;
  const orderGuids = useMemo(() => (pickOrders ?? "").split(PICK_WALK_ORDERS_SEPARATOR).filter(Boolean), [pickOrders]);
  const isOrderPick = orderGuids.length > 0;
  const pickList = useStoragePickList();
  const verify = useStorageVerify(verifyGuid);
  const orderPick = usePickWalk(orderGuids);
  const orderPickCards = useMemo(
    () =>
      orderPick.entries.map((entry) => ({
        scanId: entry.scanId,
        collectionGuid: entry.collectionGuid,
        card: entry.card,
        locationName: `${entry.locationName ?? entry.collectionName}, ${pickWalkSpotLabel(entry, t)}`,
        position: entry.locationPosition ?? 0,
        locationBatchSize: entry.locationBatchSize,
      })),
    [orderPick.entries, t],
  );
  const source: ScanCheckSource = isOrderPick
    ? {
        cards: orderPickCards,
        checkedScanIds: orderPick.pickedScanIds,
        checkedCount: orderPick.pickedCount,
        setChecked: (scanId, checked) => orderPick.setPicked([scanId], checked),
        onNotListed: undefined,
      }
    : isVerifying
    ? {
        cards: verify.cards,
        checkedScanIds: verify.verifiedScanIds,
        checkedCount: verify.verifiedCount,
        setChecked: verify.setVerified,
        onNotListed: verify.addNotInLocation,
      }
    : {
        cards: pickList.cards,
        checkedScanIds: pickList.pickedScanIds,
        checkedCount: pickList.pickedCount,
        setChecked: pickList.setPicked,
        onNotListed: undefined,
      };
  const { areModelsReady: modelsReady, haveModelsFailed: modelError, retryModels } = useScanModelsReady();
  const active = cameraMounted && appState === "active" && permission.hasPermission && !!device;
  const { canScan, isIdentifying, notice, trackLiveCorners, holdStillProgress, scanAgain, undoCheck } =
    useCardCheckScan({ source, scanCapture, isActive: active && modelsReady });
  const remaining = source.cards.length - source.checkedCount;

  const noticeTitle = (current: CardScanNotice) => {
    const name = current.cardName ?? "";
    switch (current.kind) {
      case "checked":
        if (isOrderPick) return t("business.picks.scan.picked", { name, spot: current.locationName ?? "" });
        return isVerifying
          ? t("storage.verify.scan.verified", { name, position: current.position ?? "" })
          : t("storage.pickList.scan.picked", {
              name,
              location: current.locationName ?? "",
              position: current.position ?? "",
            });
      case "already-checked":
        if (isOrderPick) return t("business.picks.scan.alreadyPicked", { name });
        return isVerifying
          ? t("storage.verify.scan.alreadyVerified", { name })
          : t("storage.pickList.scan.alreadyPicked", { name });
      case "not-listed":
        if (isOrderPick) return t("business.picks.scan.notOnPick", { name });
        return isVerifying
          ? t("storage.verify.scan.notInLocation", { name })
          : t("storage.pickList.scan.notOnList", { name });
      case "no-match":
        return t("storage.pickList.scan.noMatch");
      case "failed":
        return t("storage.pickList.scan.failed");
    }
  };

  const noticeAction = ({ kind, checkedScanId }: CardScanNotice) => {
    if (checkedScanId) {
      return { actionLabel: t("storage.pickList.scan.undo"), onAction: () => undoCheck(checkedScanId) };
    }
    if (kind === "no-match" || kind === "failed") {
      return { actionLabel: t("storage.pickList.scan.scanAgain"), onAction: scanAgain };
    }
    return {};
  };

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
              icon="checkAll"
              label={
                isOrderPick
                  ? t("business.picks.scan.title")
                  : isVerifying
                    ? t("storage.verify.scan.title")
                    : t("storage.pickList.scan.title")
              }
            />
          </View>
          <CameraChip
            dotColor={remaining > 0 ? colors.warning : colors.success}
            label={
              isOrderPick
                ? t("business.picks.scan.remaining", { count: remaining })
                : isVerifying
                ? t("storage.verify.scan.remaining", { count: remaining })
                : t("storage.pickList.scan.remaining", { count: remaining })
            }
          />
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
            tone={CARD_SCAN_NOTICE_TONES[notice.kind]}
            title={noticeTitle(notice)}
            {...noticeAction(notice)}
          />
        ) : (
          <AppText size="xs" style={{ color: colors.onCamera, textAlign: "center" }}>
            {modelsReady
              ? isOrderPick
                ? t("business.picks.scan.hint")
                : isVerifying
                ? t("storage.verify.scan.hint")
                : t("storage.pickList.scan.hint")
              : t("storage.pickList.scan.loadingModels")}
          </AppText>
        )}
        <Button variant="secondary" label={t("storage.pickList.scan.done")} onPress={() => router.back()} />
      </View>
    </View>
  );
}
