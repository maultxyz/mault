import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  SCAN_REGION_OFFSET_LIMIT,
  SORTER_LED_BRIGHTNESS_MAX,
  SORTER_LED_BRIGHTNESS_MIN,
  sorterLedBrightnessPercent,
} from "@magic-vault/shared";
import { CAPTURE_TIMING_TYPED_MAX_MS, MATCHES_NEEDED_TYPED_MAX, SCAN_REGION_COVERAGE_MIN } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert, Linking, ScrollView, View } from "react-native";
import { useCameraPermission } from "react-native-vision-camera";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { SaveBar } from "@/components/ui/save-bar";
import { SliderField } from "@/components/ui/slider-field";
import { Surface } from "@/components/ui/surface";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { SwitchRow } from "@/components/ui/switch-row";
import { useScanSettingsDraft } from "@/features/calibration/api/use-scan-settings-draft";
import { useSorterLedPreview } from "@/features/calibration/api/use-sorter-led-preview";
import { useSorterLedsEnabled } from "@/features/sorter/api/use-sorter-leds-enabled";
import { useSystemBenchmark } from "@/features/calibration/api/use-system-benchmark";
import { ScanRegionEditor } from "@/features/calibration/components/scan-region-editor";
import { SystemBenchmarkSection } from "@/features/calibration/components/system-benchmark-section";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useTheme } from "@/hooks/use-theme";
import {
  CAPTURE_SETTLE_DELAY_SLIDER_MAX,
  MATCHES_NEEDED_MIN,
  MATCHES_NEEDED_SLIDER_MAX,
  sliderMax,
} from "@/lib/constants/calibration";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";

export default function CalibrationScanRegionScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const sorter = useSorter();
  const permission = useCameraPermission();
  const draft = useScanSettingsDraft();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const isSystemBenchmarkEnabled = billing.data?.featureFlags?.systemBenchmark === true;
  const systemBenchmark = useSystemBenchmark();
  const isSorterLedsEnabled = useSorterLedsEnabled();
  const ledPreview = useSorterLedPreview(draft.ledBrightness, isSorterLedsEnabled);
  const pct = (value: number) => Math.round(value * 100);
  const percentLabel = (value: number) => t("calibration.scanRegion.percent", { value: pct(value) });

  usePreventRemove(draft.isDirty && !draft.isSaving, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("calibration.sections.scanRegion.title")} subtitle={sorter.device?.name} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl, gap: SPACING.lg + SPACING.xs }}>
        <SettingsSection title={t("calibration.scanRegion.heading")} description={t("calibration.scanRegion.instructions")}>
          <Surface style={{ gap: SPACING.md }}>
            {permission.hasPermission ? (
              <ScanRegionEditor
                region={draft.region}
                onChange={draft.setRegion}
                isDetectionPaused={systemBenchmark.isRunning}
              />
            ) : permission.canRequestPermission ? (
              <Button
                variant="secondary"
                icon="camera"
                label={t("scan.allowCamera")}
                onPress={() => void permission.requestPermission()}
              />
            ) : (
              <>
                <AppText size="sm" tone="secondary">
                  {t("scan.cameraPermissionSettings")}
                </AppText>
                <Button
                  variant="secondary"
                  icon="camera"
                  label={t("common.openSettings")}
                  onPress={() => void Linking.openSettings()}
                />
              </>
            )}
            <AppText size="xs" tone="secondary">
              {t("calibration.scanRegion.liveDetectionHint")}
            </AppText>
            <SliderField
              label={t("calibration.scanRegion.size")}
              valueLabel={percentLabel(draft.region.coverage)}
              numberInput={{ unit: t("units.percent") }}
              accessibilityLabel={t("calibration.scanRegion.size")}
              min={pct(SCAN_REGION_COVERAGE_MIN)}
              max={100}
              value={pct(draft.region.coverage)}
              onValueChange={(value) => draft.setRegion({ ...draft.region, coverage: value / 100 })}
            />
            <SliderField
              label={t("calibration.scanRegion.offsetX")}
              valueLabel={percentLabel(draft.region.offsetX)}
              numberInput={{ unit: t("units.percent") }}
              accessibilityLabel={t("calibration.scanRegion.offsetX")}
              min={-pct(SCAN_REGION_OFFSET_LIMIT)}
              max={pct(SCAN_REGION_OFFSET_LIMIT)}
              value={pct(draft.region.offsetX)}
              onValueChange={(value) => draft.setRegion({ ...draft.region, offsetX: value / 100 })}
            />
            <SliderField
              label={t("calibration.scanRegion.offsetY")}
              valueLabel={percentLabel(draft.region.offsetY)}
              numberInput={{ unit: t("units.percent") }}
              accessibilityLabel={t("calibration.scanRegion.offsetY")}
              min={-pct(SCAN_REGION_OFFSET_LIMIT)}
              max={pct(SCAN_REGION_OFFSET_LIMIT)}
              value={pct(draft.region.offsetY)}
              onValueChange={(value) => draft.setRegion({ ...draft.region, offsetY: value / 100 })}
            />
            <Button size="sm" variant="ghost" icon="refresh" label={t("calibration.scanRegion.resetToDefault")} onPress={draft.resetRegion} />
          </Surface>
        </SettingsSection>

        <Surface style={{ gap: SPACING.xl }}>
          <SliderField
            label={t("calibration.scanRegion.captureSettleLabel")}
            description={t("calibration.scanRegion.captureSettleDescription")}
            valueLabel={t("calibration.msValue", { value: draft.captureSettleDelayMs })}
            numberInput={{ unit: t("units.milliseconds"), max: CAPTURE_TIMING_TYPED_MAX_MS }}
            accessibilityLabel={t("calibration.scanRegion.captureSettleLabel")}
            min={0}
            max={sliderMax(draft.captureSettleDelayMs, CAPTURE_SETTLE_DELAY_SLIDER_MAX)}
            step={10}
            value={draft.captureSettleDelayMs}
            onValueChange={draft.setCaptureSettleDelayMs}
          />
          <SliderField
            label={t("calibration.scanRegion.matchesNeededLabel")}
            description={t("calibration.scanRegion.matchesNeededDescription")}
            valueLabel={String(draft.matchesNeeded)}
            numberInput={{ max: MATCHES_NEEDED_TYPED_MAX }}
            accessibilityLabel={t("calibration.scanRegion.matchesNeededLabel")}
            min={MATCHES_NEEDED_MIN}
            max={sliderMax(draft.matchesNeeded, MATCHES_NEEDED_SLIDER_MAX)}
            value={draft.matchesNeeded}
            onValueChange={draft.setMatchesNeeded}
          />
          <SwitchRow
            title={t("calibration.scanRegion.checkBothOrientationsLabel")}
            description={t("calibration.scanRegion.checkBothOrientationsDescription")}
            value={draft.checkBothOrientations}
            onValueChange={draft.setCheckBothOrientations}
          />
        </Surface>

        {isSorterLedsEnabled ? (
          <SettingsSection title={t("calibration.sorterLeds.heading")} description={t("calibration.sorterLeds.description")}>
            <Surface style={{ gap: SPACING.md }}>
              <SliderField
                label={t("calibration.sorterLeds.brightnessLabel")}
                valueLabel={t("calibration.sorterLeds.percent", { value: sorterLedBrightnessPercent(draft.ledBrightness) })}
                numberInput={{
                  value: sorterLedBrightnessPercent(draft.ledBrightness),
                  min: sorterLedBrightnessPercent(SORTER_LED_BRIGHTNESS_MIN),
                  max: 100,
                  unit: t("units.percent"),
                  onCommit: (percent) =>
                    draft.setLedBrightness(
                      Math.max(SORTER_LED_BRIGHTNESS_MIN, Math.round((percent / 100) * SORTER_LED_BRIGHTNESS_MAX)),
                    ),
                }}
                accessibilityLabel={t("calibration.sorterLeds.brightnessLabel")}
                min={SORTER_LED_BRIGHTNESS_MIN}
                max={SORTER_LED_BRIGHTNESS_MAX}
                value={draft.ledBrightness}
                onValueChange={draft.setLedBrightness}
              />
              <AppText
                size="xs"
                tone={ledPreview.isPreviewFailing ? "destructive" : "secondary"}
                accessibilityLiveRegion={ledPreview.isPreviewFailing ? "polite" : undefined}
              >
                {ledPreview.isPreviewFailing
                  ? t("calibration.sorterLeds.previewFailed")
                  : ledPreview.canPreview
                  ? t("calibration.sorterLeds.previewHint")
                  : sorter.isConnected
                    ? t("calibration.sorterLeds.unsupported", { version: FIRMWARE_FEATURE_MIN_VERSIONS.ledStrips })
                    : t("calibration.sorterLeds.offlineHint")}
              </AppText>
            </Surface>
          </SettingsSection>
        ) : null}

        {isSystemBenchmarkEnabled ? <SystemBenchmarkSection benchmark={systemBenchmark} /> : null}
      </ScrollView>
      <SaveBar
        visible={draft.isDirty}
        saving={draft.isSaving}
        onSave={() => void draft.save()}
        onDiscard={draft.discard}
        errorMessage={draft.saveError ? t("calibration.saveFailed") : undefined}
      />
    </View>
  );
}
