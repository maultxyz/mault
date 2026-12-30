import { zodResolver } from "@hookform/resolvers/zod";
import {
  DEFAULT_CHECK_BOTH_ORIENTATIONS,
  DEFAULT_SCAN_REGION,
  OCR_REGIONS_BY_GAME_KEY,
  type PrintingChoiceFormValues,
  printingChoiceSchema,
  readsPrintedLanguageEveryScan,
  scanOcrMode,
} from "@magic-vault/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router, useIsFocused } from "expo-router";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Camera, type CameraRef, useCameraPermission } from "react-native-vision-camera";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { cardSetsQueryOptions, setPrintingsQueryOptions } from "@/features/cards/api/card-sets";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraFrameAspectRatio } from "@/features/scanner/api/use-camera-frame-aspect-ratio";
import { useCameraTorch } from "@/features/scanner/api/use-camera-torch";
import { useCameraTuning } from "@/features/scanner/api/use-camera-tuning";
import { useScanCapture } from "@/features/scanner/api/use-scan-capture";
import { CameraPermissionEmptyState } from "@/features/scanner/components/camera-permission-empty-state";
import { CameraSourceControls } from "@/features/scanner/components/camera-source-controls";
import { CameraTuningControls } from "@/features/scanner/components/camera-tuning-controls";
import { PrintingCheckResult } from "@/features/scanner/components/printing-check-result";
import { ScanRegionOverlay } from "@/features/scanner/components/scan-region-overlay";
import { checkPrinting } from "@/features/scanner/lib/check-printing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useScanModelsReady } from "@/features/storage/api/use-scan-models-ready";
import { useAppState } from "@/hooks/use-app-state";
import { useCameraMountReady } from "@/hooks/use-camera-mount-ready";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { PRINTING_CHECK_VISIBLE_OPTIONS_MAX } from "@/lib/constants/scanner";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";

export default function PrintingCheckScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const isFocused = useIsFocused();
  const isCameraMounted = useCameraMountReady(isFocused);
  const appState = useAppState();
  const permission = useCameraPermission();
  const camera = useCameraChoice();
  const device = camera.device;
  const cameraRef = useRef<CameraRef>(null);
  const torch = useCameraTorch(device, cameraRef);
  const cameraTuning = useCameraTuning(device, cameraRef);
  const { photoOutput, liveFrameOutput, capture } = useScanCapture(cameraRef);
  const frameAspectRatio = useCameraFrameAspectRatio();
  const { areModelsReady, haveModelsFailed, retryModels } = useScanModelsReady();
  const sorter = useSorter();
  const { collection, collectionsQuery } = useScanTarget();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  const [openPicker, setOpenPicker] = useState<"set" | "card" | null>(null);
  const gameKey = collection?.game?.key ?? null;
  const collectionGuid = gameKey ? (collection?.guid ?? null) : null;
  const region = sorter.device?.scanRegion ?? DEFAULT_SCAN_REGION;
  const isCameraActive = isCameraMounted && appState === "active" && permission.hasPermission && !!device;

  const { control, handleSubmit, setValue, formState } = useForm<PrintingChoiceFormValues>({
    resolver: zodResolver(printingChoiceSchema),
    defaultValues: { setCode: "", cardId: "" },
  });
  const setCode = useWatch({ control, name: "setCode" });
  const cardId = useWatch({ control, name: "cardId" });
  const setsQuery = useQuery(cardSetsQueryOptions(collectionGuid));
  const printingsQuery = useQuery(setPrintingsQueryOptions(collectionGuid, setCode));
  const sets = setsQuery.data ?? [];
  const printings = printingsQuery.data ?? [];
  const chosenSet = sets.find((set) => set.code === setCode);
  const chosenPrinting = printings.find((printing) => printing.id === cardId);
  const printingLabel = (printing: (typeof printings)[number]) =>
    [printing.name, printing.collectorNumber].filter(Boolean).join(" ");

  const check = useMutation({
    mutationFn: (values: PrintingChoiceFormValues) =>
      checkPrinting({
        capture,
        cardId: values.cardId,
        collectionGuid: collectionGuid ?? "",
        region,
        options: {
          checkBothOrientations: sorter.device?.checkBothOrientations ?? DEFAULT_CHECK_BOTH_ORIENTATIONS,
          ocrMode: scanOcrMode(
            orgSettings,
            (OCR_REGIONS_BY_GAME_KEY[gameKey ?? ""]?.length ?? 0) > 0,
            readsPrintedLanguageEveryScan(collection, gameKey ?? undefined),
          ),
          gameKey,
        },
      }),
  });
  const choose = (field: keyof PrintingChoiceFormValues, value: string) => {
    if (field === "setCode" && value !== setCode) setValue("cardId", "");
    setValue(field, value, { shouldValidate: formState.isSubmitted });
    check.reset();
    setOpenPicker(null);
  };
  const isMissingChoice = !!formState.errors.setCode || !!formState.errors.cardId;

  return (
    <Screen header={<PageHeader title={t("printingCheck.title")} onBack={() => router.back()} />}>
      {!permission.hasPermission ? (
        <CameraPermissionEmptyState
          canRequestPermission={permission.canRequestPermission}
          onRequestPermission={() => void permission.requestPermission()}
        />
      ) : !device ? (
        <EmptyState icon="camera" title={t("scan.noCamera")} />
      ) : !collectionsQuery.isPending && !collectionGuid ? (
        <EmptyState icon="collections" title={t("printingCheck.noCollection")} />
      ) : (
        <View style={{ gap: SPACING.lg }}>
          <AppText size="sm" tone="secondary">
            {t("printingCheck.description")}
          </AppText>
          <View
            style={{
              alignSelf: "center",
              width: "70%",
              aspectRatio: frameAspectRatio,
              overflow: "hidden",
              borderRadius: SURFACE_RADIUS,
              backgroundColor: colors.camera,
            }}
          >
            {isCameraMounted ? (
              <Camera
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                device={device}
                isActive={isCameraActive}
                outputs={liveFrameOutput ? [photoOutput, liveFrameOutput] : [photoOutput]}
                resizeMode="cover"
                orientationSource="interface"
                zoom={cameraTuning.appliedZoom}
                onStarted={() => {
                  torch.onCameraStarted();
                  cameraTuning.onCameraStarted();
                }}
              />
            ) : null}
            <ScanRegionOverlay region={region} frameAspect={frameAspectRatio} strokeColor={colors.onCamera} />
          </View>
          <CameraSourceControls camera={camera} torch={torch} />
          {cameraTuning.isAvailable ? (
            <Surface>
              <CameraTuningControls tuning={cameraTuning} />
            </Surface>
          ) : null}
          <Surface style={{ gap: SPACING.md }}>
            <SelectField
              label={t("printingCheck.set")}
              value={chosenSet ? `${chosenSet.name} (${chosenSet.code.toUpperCase()})` : null}
              placeholder={setsQuery.isPending ? t("common.loading") : t("printingCheck.chooseSet")}
              disabled={setsQuery.isPending || check.isPending}
              onPress={() => setOpenPicker("set")}
            />
            {printingsQuery.isError ? (
              <QueryErrorState error={printingsQuery.error} onRetry={() => void printingsQuery.refetch()} />
            ) : (
              <SelectField
                label={t("printingCheck.card")}
                value={chosenPrinting ? printingLabel(chosenPrinting) : null}
                placeholder={printingsQuery.isLoading ? t("common.loading") : t("printingCheck.chooseCard")}
                disabled={!setCode || printingsQuery.isLoading || check.isPending}
                onPress={() => setOpenPicker("card")}
              />
            )}
            {isMissingChoice ? (
              <AppText size="xs" tone="destructive" accessibilityRole="alert" accessibilityLiveRegion="polite">
                {t("printingCheck.choiceRequired")}
              </AppText>
            ) : null}
            <Button
              icon="camera"
              label={check.isPending ? t("printingCheck.checking") : t("printingCheck.check")}
              loading={check.isPending}
              disabled={!isCameraActive || !areModelsReady || check.isPending}
              onPress={() => void handleSubmit((values) => check.mutate(values))()}
            />
          </Surface>
          {haveModelsFailed ? (
            <Callout
              tone="destructive"
              title={t("scan.modelErrorTitle")}
              description={t("recovery.scannerNotReady")}
              action={<Button size="sm" variant="secondary" label={t("recovery.retry")} onPress={retryModels} />}
            />
          ) : null}
          {check.isError ? (
            <Callout tone="destructive" title={t("printingCheck.failed")} error={check.error} />
          ) : null}
          <View accessibilityLiveRegion="polite">
            {check.data ? <PrintingCheckResult outcome={check.data} /> : null}
          </View>
        </View>
      )}
      <OptionSheet
        visible={openPicker === "set"}
        title={t("printingCheck.set")}
        options={sets.map((set) => ({ value: set.code, label: set.name, description: set.code.toUpperCase() }))}
        selected={setCode ? [setCode] : []}
        searchPlaceholder={t("printingCheck.searchSets")}
        maxVisibleOptions={PRINTING_CHECK_VISIBLE_OPTIONS_MAX}
        emptyMessage={t("printingCheck.noSets")}
        onSelect={(value) => choose("setCode", value)}
        onClose={() => setOpenPicker(null)}
      />
      <OptionSheet
        visible={openPicker === "card"}
        title={t("printingCheck.card")}
        options={printings.map((printing) => ({ value: printing.id, label: printingLabel(printing) }))}
        selected={cardId ? [cardId] : []}
        searchPlaceholder={t("printingCheck.searchCards")}
        maxVisibleOptions={PRINTING_CHECK_VISIBLE_OPTIONS_MAX}
        emptyMessage={t("printingCheck.noCards")}
        onSelect={(value) => choose("cardId", value)}
        onClose={() => setOpenPicker(null)}
      />
    </Screen>
  );
}
