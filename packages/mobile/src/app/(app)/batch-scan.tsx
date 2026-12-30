import { useKeepAwake } from "expo-keep-awake";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as DocumentPicker from "expo-document-picker";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, type CameraRef, useCameraPermission, usePhotoOutput } from "react-native-vision-camera";
import { CARD_SEARCH_ALL_LANGUAGES } from "@magic-vault/shared";
import { OptionSheet } from "@/components/ui/option-sheet";
import { AppText } from "@/components/ui/app-text";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Surface } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast-provider";
import { useBatchScan } from "@/features/scanner/api/use-batch-scan";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { CameraPickerToggle } from "@/features/scanner/components/camera-picker-toggle";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { CameraNoticeAction } from "@/features/scanner/components/camera-notice-action";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { BatchScanCardSheet } from "@/features/scanner/components/batch-scan-card-sheet";
import { BatchScanCorrectionSheet } from "@/features/scanner/components/batch-scan-correction-sheet";
import { BatchScanPhoto } from "@/features/scanner/components/batch-scan-photo";
import { BatchScanRow } from "@/features/scanner/components/batch-scan-row";
import { batchScanCardNeedsChecking, batchScanFinishChoices } from "@/features/scanner/lib/batch-scan";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { CameraChip } from "@/features/scanner/components/camera-chip";
import { CameraEmptyStateFrame } from "@/features/scanner/components/camera-empty-state-frame";
import { CameraNotice } from "@/features/scanner/components/camera-notice";
import { ScanDestinationSheet } from "@/features/scanner/components/scan-destination-sheet";
import { ScanRemovalQueueSheet } from "@/features/scanner/components/scan-removal-queue-sheet";
import { ShutterButton } from "@/features/scanner/components/shutter-button";
import { captureFrame, photoFileToCapturedFrame } from "@/features/scanner/lib/frame";
import { warmScanModels } from "@/features/scanner/lib/inference";
import { useAppState } from "@/hooks/use-app-state";
import { useTheme } from "@/hooks/use-theme";
import {
  BATCH_CAPTURE_TARGET_RESOLUTION,
  BATCH_SCAN_PHOTO_MAX_HEIGHT_RATIO,
  BATCH_SCAN_PHOTO_MIME_TYPE,
  BATCH_WORKING_LONG_SIDE,
  NOT_FOIL_OPTION_VALUE,
} from "@/lib/constants/scanner";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { BatchScanMode } from "@/lib/interfaces/scanner";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";

export default function BatchScanScreen() {
  useKeepAwake();
  const { t } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const focused = useIsFocused();
  const cameraMounted = useCameraMountReady(focused);
  const appState = useAppState();
  const permission = useCameraPermission();
  const camera = useCameraChoice();
  const cameraRef = useRef<CameraRef>(null);
  const device = camera.device;
  const torch = useCameraTorch(device, cameraRef);
  const photoOutput = usePhotoOutput({ targetResolution: BATCH_CAPTURE_TARGET_RESOLUTION, qualityPrioritization: "balanced" });
  const { mode: initialMode } = useLocalSearchParams<{ mode?: BatchScanMode }>();
  const batch = useBatchScan(initialMode === "remove" ? "remove" : "add");
  const [modelsReady, setModelsReady] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [openCardKey, setOpenCardKey] = useState<string | null>(null);
  const [correctingKey, setCorrectingKey] = useState<string | null>(null);
  const [choosingMode, setChoosingMode] = useState(false);
  const [choosingFinishKey, setChoosingFinishKey] = useState<string | null>(null);
  const [removalReviewOpen, setRemovalReviewOpen] = useState(false);
  const [destinationPickerOpen, setDestinationPickerOpen] = useState(false);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const isRemoveMode = batch.mode === "remove";
  const pileName = batch.pileScope ? t("scanPile.chip", { game: batch.scanPileGame?.name ?? "" }) : null;
  const destinationName = pileName ??
    (batch.collection && (batch.storageLocation || batch.scanDestination.canStore)
      ? t("scan.destination.collectionAndLocation", {
          collection: batch.collection.name,
          location: batch.storageLocation?.name ?? t("scan.destination.noLocation"),
        })
      : batch.collection?.name);
  const canScanBatch = !!batch.collection || !!batch.pileScope;
  const canChooseDestination =
    !isRemoveMode && !batch.pileScope && !!batch.collection && batch.scanDestination.canStore && !batch.isSaving;
  const openDestinationPicker = canChooseDestination ? () => setDestinationPickerOpen(true) : undefined;
  const destinationSheet = (
    <ScanDestinationSheet
      visible={destinationPickerOpen}
      scanDestination={batch.scanDestination}
      offersSortWithRules={false}
      onClose={() => setDestinationPickerOpen(false)}
    />
  );
  const openCardIndex = batch.cards.findIndex((card) => card.key === openCardKey);
  const openCard = openCardIndex >= 0 ? batch.cards[openCardIndex] : null;
  const correcting = batch.cards.find((card) => card.key === correctingKey) ?? null;
  const choosingFinish = batch.cards.find((card) => card.key === choosingFinishKey) ?? null;
  const finishChoices = choosingFinish ? batchScanFinishChoices(choosingFinish, batch.scanGame?.foilTypes ?? []) : null;
  const correctionScope = batch.pileScope
    ? { gameKey: batch.pileScope.gameKey }
    : batch.collection
      ? { collectionGuid: batch.collection.guid }
      : null;
  const isReviewing = !!batch.photo;
  const active = cameraMounted && appState === "active" && permission.hasPermission && !!device && !isReviewing;
  const isProcessing = !!batch.progress;
  const includedCount = batch.cards.filter(
    (card) => card.included && (card.status === "done" || !!card.correctedCard),
  ).length;
  const needsCheckingCount = batch.cards.filter(batchScanCardNeedsChecking).length;
  const isBusy = batch.isSaving || batch.isQueueingRemoval;

  useEffect(() => {
    warmScanModels()
      .then(() => setModelsReady(true))
      .catch((err: unknown) => setModelError(err instanceof Error ? err.message : String(err)));
  }, []);

  const takePhoto = async () => {
    setIsCapturing(true);
    try {
      const frame = await captureFrame(
        photoOutput,
        BATCH_WORKING_LONG_SIDE,
        previewSize.width > 0 && previewSize.height > 0 ? previewSize.width / previewSize.height : undefined,
      );
      setIsCapturing(false);
      await batch.processPhoto(frame);
    } catch {
      setIsCapturing(false);
      showToast({ message: t("batchScan.captureFailed"), tone: "destructive" });
    }
  };

  const hasScanTools = useMobileScanToolsEnabled();
  const [waitingPhotoUris, setWaitingPhotoUris] = useState<string[]>([]);
  const openPhotoFiles = async (photoUris: string[]) => {
    const [photoUri, ...laterPhotoUris] = photoUris;
    setWaitingPhotoUris(laterPhotoUris);
    if (!photoUri) return;
    setIsCapturing(true);
    try {
      const frame = await photoFileToCapturedFrame(photoUri, BATCH_WORKING_LONG_SIDE);
      setIsCapturing(false);
      await batch.processPhoto(frame);
    } catch {
      setIsCapturing(false);
      showToast({ message: t("batchScan.openPhotoFailed"), tone: "destructive" });
    }
  };
  const choosePhotos = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: BATCH_SCAN_PHOTO_MIME_TYPE,
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (!picked.canceled) await openPhotoFiles(picked.assets.map((asset) => asset.uri));
    } catch {
      showToast({ message: t("batchScan.openPhotoFailed"), tone: "destructive" });
    }
  };
  const leavePhoto = () => {
    batch.reset();
    if (waitingPhotoUris.length > 0) void openPhotoFiles(waitingPhotoUris);
  };

  const saveCards = async () => {
    const { saved, failed } = await batch.save();
    if (failed > 0) {
      Alert.alert(t("batchScan.savePartialTitle", { count: saved }), t("batchScan.savePartialDescription", { count: failed }));
      return;
    }
    leavePhoto();
    showToast({
      message: batch.pileScope ? t("scanPile.addedFromBatch", { count: saved }) : t("batchScan.savedTitle", { count: saved }),
      tone: "success",
    });
  };

  const reviewRemoval = async () => {
    const failedLookups = await batch.queueCardsForRemoval();
    if (failedLookups > 0) {
      Alert.alert(
        t("batchScan.removalLookupFailedTitle", { count: failedLookups }),
        t("batchScan.removalLookupFailedDescription"),
      );
      return;
    }
    setRemovalReviewOpen(true);
  };

  const finishRemoval = (removedCount: number) => {
    if (waitingPhotoUris.length > 0) {
      setRemovalReviewOpen(false);
      leavePhoto();
    } else {
      router.back();
    }
    showToast({ message: t("scan.removal.notice.removed", { count: removedCount }), tone: "success" });
  };

  const modeControl = (
    <View style={{ alignSelf: "stretch" }} pointerEvents={batch.isSaving || batch.isQueueingRemoval ? "none" : "auto"}>
      <SegmentedControl
        options={[
          { value: "add", label: t("batchScan.modeAdd") },
          { value: "remove", label: t("batchScan.modeRemove") },
        ]}
        value={batch.mode}
        onChange={batch.setMode}
      />
    </View>
  );

  const progressText = batch.progress
    ? batch.progress.stage === "finding"
      ? t("batchScan.finding", { done: batch.progress.done, total: batch.progress.total })
      : t("batchScan.identifyingProgress", { done: batch.progress.done + 1, total: batch.progress.total })
    : batch.cards.length === 0
      ? null
      : t(isRemoveMode ? "batchScan.selectedToRemove" : "batchScan.selectedToAdd", {
          included: isRemoveMode ? batch.removableCount : includedCount,
          count: batch.cards.length,
        });

  if (isReviewing && batch.photo) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {focused ? <StatusBar style="auto" /> : null}
        <PageHeader
          title={t("batchScan.title")}
          subtitle={isRemoveMode ? batch.collection?.name : destinationName}
          onBack={() => router.back()}
        />
        <ScrollView contentContainerStyle={{ paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xl, gap: SPACING.lg + SPACING.xs }}>
          <View style={{ paddingHorizontal: SCREEN_GUTTER, gap: SPACING.md }}>
            <BatchScanPhoto
              photo={batch.photo}
              cards={batch.cards}
              maxHeight={windowHeight * BATCH_SCAN_PHOTO_MAX_HEIGHT_RATIO}
              selectedKey={openCardKey}
              onSelectCard={setOpenCardKey}
            />
            {progressText ? (
              <View style={{ gap: SPACING.xs }} accessibilityLiveRegion="polite">
                <AppText weight="semibold">{progressText}</AppText>
                {!isProcessing && needsCheckingCount > 0 ? (
                  <AppText size="sm" style={{ color: colors.warningForeground }}>
                    {t("batchScan.needsChecking", { count: needsCheckingCount })}
                  </AppText>
                ) : null}
                {!isProcessing ? (
                  <AppText size="sm" tone="secondary">
                    {t("batchScan.tapCardHint")}
                  </AppText>
                ) : null}
              </View>
            ) : null}
            {waitingPhotoUris.length > 0 ? (
              <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
                {t("batchScan.photosLeft", { count: waitingPhotoUris.length })}
              </AppText>
            ) : null}
            <ListGroup>
              <ListRow
                icon="multiCard"
                title={t("batchScan.mode")}
                value={t(isRemoveMode ? "batchScan.modeRemove" : "batchScan.modeAdd")}
                disabled={isBusy}
                onPress={() => setChoosingMode(true)}
              />
              {canChooseDestination && batch.collection ? (
                <ListRow
                  icon="storage"
                  title={t("scan.destination.title")}
                  value={batch.storageLocation?.name ?? t("scan.destination.noLocation")}
                  onPress={() => setDestinationPickerOpen(true)}
                />
              ) : null}
            </ListGroup>
          </View>
          {!isProcessing && batch.cards.length === 0 ? (
            <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
              <Callout tone="warning" title={t("batchScan.noneFoundTitle")} description={t("batchScan.noneFoundDescription")} />
            </View>
          ) : (
            <Surface padded={false} style={{ marginHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.xs }}>
              {batch.cards.map((card, index) => (
                <View key={card.key}>
                  <BatchScanRow
                    index={index}
                    card={card}
                    gameFoilTypes={batch.scanGame?.foilTypes ?? []}
                    isRemoveMode={isRemoveMode}
                    onToggleIncluded={() => batch.toggleIncluded(card.key)}
                    onChooseFinish={() => setChoosingFinishKey(card.key)}
                    onOpen={() => setOpenCardKey(card.key)}
                  />
                </View>
              ))}
            </Surface>
          )}
        </ScrollView>
        <BottomActionBar direction="row">
          <Button
            style={{ flex: 1 }}
            variant="secondary"
            icon={waitingPhotoUris.length > 0 ? "arrowRight" : "camera"}
            label={waitingPhotoUris.length > 0 ? t("batchScan.skipPhoto") : t("batchScan.retake")}
            disabled={isBusy}
            onPress={leavePhoto}
          />
          {isRemoveMode ? (
            <Button
              style={{ flex: 1 }}
              variant="destructive"
              icon="trash"
              label={t("batchScan.reviewRemoval", { count: batch.removableCount })}
              loading={batch.isQueueingRemoval}
              disabled={isProcessing || batch.removableCount === 0}
              onPress={() => void reviewRemoval()}
            />
          ) : (
            <Button
              style={{ flex: 1 }}
              icon="plus"
              label={
                batch.pileScope
                  ? t("scanPile.addBatchCards", { count: includedCount })
                  : t("batchScan.addCards", { count: includedCount })
              }
              loading={batch.isSaving}
              disabled={isProcessing || includedCount === 0}
              onPress={() => void saveCards()}
            />
          )}
        </BottomActionBar>
        {correctionScope ? (
          <BatchScanCorrectionSheet
            card={correcting}
            scope={correctionScope}
            defaultLanguage={
              batch.pileScope && batch.pileScope.lang !== CARD_SEARCH_ALL_LANGUAGES
                ? batch.pileScope.lang
                : (correcting?.correctedCard?.lang ?? correcting?.outcome?.card?.lang)
            }
            onSelect={(selected) => {
              if (correctingKey) batch.correctCard(correctingKey, selected);
              setCorrectingKey(null);
            }}
            onClose={() => setCorrectingKey(null)}
          />
        ) : null}
        <BatchScanCardSheet
          card={openCard}
          index={openCardIndex}
          isRemoveMode={isRemoveMode}
          canSearch={!!correctionScope}
          canDetectAgain={!!batch.detectCardAgain && !isProcessing}
          onToggleIncluded={() => {
            if (openCardKey) batch.toggleIncluded(openCardKey);
          }}
          onChooseAlternative={(alternative) => {
            if (openCardKey) batch.correctCard(openCardKey, alternative);
            setOpenCardKey(null);
          }}
          onSearch={() => {
            setCorrectingKey(openCardKey);
            setOpenCardKey(null);
          }}
          onDetectAgain={() => {
            const key = openCardKey;
            setOpenCardKey(null);
            if (key) void batch.detectCardAgain?.(key);
          }}
          onClose={() => setOpenCardKey(null)}
        />
        <OptionSheet
          visible={choosingMode}
          title={t("batchScan.mode")}
          options={[
            { value: "add", label: t("batchScan.modeAdd") },
            { value: "remove", label: t("batchScan.modeRemove") },
          ]}
          selected={[batch.mode]}
          onSelect={(value) => {
            batch.setMode(value === "remove" ? "remove" : "add");
            setChoosingMode(false);
          }}
          onClose={() => setChoosingMode(false)}
        />
        <OptionSheet
          visible={!!finishChoices}
          title={t("batchScan.finish")}
          description={choosingFinish?.correctedCard?.name ?? choosingFinish?.outcome?.card?.name}
          options={[
            ...(finishChoices?.allowsNonFoil ? [{ value: NOT_FOIL_OPTION_VALUE, label: t("batchScan.nonFoil") }] : []),
            ...(finishChoices?.foilTypes ?? []).map((foilType) => ({ value: foilType, label: foilType })),
          ]}
          selected={[choosingFinish?.foilType ?? NOT_FOIL_OPTION_VALUE]}
          onSelect={(value) => {
            if (choosingFinishKey) batch.setFoilType(choosingFinishKey, value === NOT_FOIL_OPTION_VALUE ? null : value);
            setChoosingFinishKey(null);
          }}
          onClose={() => setChoosingFinishKey(null)}
        />
        {batch.collection ? (
          <ScanRemovalQueueSheet
            visible={removalReviewOpen}
            removal={batch.removal}
            collectionName={batch.collection.name}
            onClose={() => setRemovalReviewOpen(false)}
            onRemoved={finishRemoval}
          />
        ) : null}
        {destinationSheet}
      </View>
    );
  }

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.camera }}
      onLayout={(event) =>
        setPreviewSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })
      }
    >
      {focused ? <StatusBar style="light" /> : null}
      {!permission.hasPermission ? (
        <CameraEmptyStateFrame>
          <CameraPermissionEmptyState
            canRequestPermission={permission.canRequestPermission}
            onRequestPermission={() => void permission.requestPermission()}
          />
        </CameraEmptyStateFrame>
      ) : device ? (
        cameraMounted ? (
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
        ) : null
      ) : (
        <CameraEmptyStateFrame>
          <EmptyState icon="camera" title={t("scan.noCamera")} />
        </CameraEmptyStateFrame>
      )}

      <CameraColorScope>
        <View
          pointerEvents="box-none"
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: SPACING.sm,
            paddingTop: insets.top + SPACING.md,
            paddingHorizontal: SCREEN_GUTTER,
          }}
        >
          <IconButton icon="back" variant="camera" accessibilityLabel={t("common.back")} onPress={() => router.back()} />
          <View style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
            <CameraChip
              icon="multiCard"
              dotColor={isRemoveMode ? colors.destructive : undefined}
              label={
                canScanBatch
                  ? isRemoveMode && batch.collection
                    ? t("scan.removal.title", { collection: batch.collection.name })
                    : (destinationName ?? batch.collection?.name ?? "")
                  : t("batchScan.title")
              }
              onPress={openDestinationPicker}
            />
          </View>
          <CameraPickerToggle camera={camera} />
          <TorchToggle torch={torch} />
        </View>
        <View pointerEvents="box-none" style={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SPACING.sm }}>
          <TorchBrightness torch={torch} />
        </View>

        <View
          style={{
            position: "absolute",
            left: SCREEN_GUTTER,
            right: SCREEN_GUTTER,
            bottom: insets.bottom + SPACING.lg,
            gap: SPACING.md,
            alignItems: "center",
          }}
        >
          {modelError ? (
            <CameraNotice tone="destructive" title={t("scan.modelErrorTitle")} description={modelError} />
          ) : !canScanBatch ? (
            <CameraNotice tone="warning" title={t("scan.noCollectionTitle")} description={t("scan.noCollectionDescription")} />
          ) : (
            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <AppText
                accessibilityRole="header"
                size="lg"
                heading
                weight="semibold"
                style={{ color: colors.onCamera, textAlign: "center" }}
              >
                {t("batchScan.title")}
              </AppText>
              <AppText size="sm" accessibilityLiveRegion="polite" style={{ color: colors.onCamera, textAlign: "center" }}>
                {modelsReady ? t("batchScan.hint") : t("batchScan.loadingModels")}
              </AppText>
            </View>
          )}
          {modeControl}
          <ShutterButton
            running={isCapturing}
            icon="camera"
            label={t("batchScan.takePhoto")}
            disabled={!active || !modelsReady || !!modelError || isCapturing || !canScanBatch}
            onPress={() => void takePhoto()}
          />
          {hasScanTools ? (
            <CameraNoticeAction
              label={t("batchScan.choosePhotos")}
              disabled={!modelsReady || !!modelError || isCapturing || !canScanBatch}
              onPress={() => void choosePhotos()}
            />
          ) : null}
        </View>
      </CameraColorScope>
      {destinationSheet}
    </View>
  );
}
