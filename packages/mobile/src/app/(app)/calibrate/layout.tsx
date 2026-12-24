import { router, useNavigation, usePreventRemove } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { computeBinCount } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { SaveBar } from "@/components/ui/save-bar";
import { SelectField } from "@/components/ui/select-field";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { useDetectModuleCount } from "@/features/calibration/api/use-detect-module-count";
import { useLayoutDraft } from "@/features/calibration/api/use-layout-draft";
import { OfflineCalibrationCallout } from "@/features/calibration/components/offline-calibration-callout";
import { BinSlot } from "@/features/calibration/components/bin-slot";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useTheme } from "@/hooks/use-theme";
import { BIN_SLOTS_PHYSICAL_ORDER } from "@/lib/constants/calibration";
import { SCREEN_GUTTER, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";

export default function CalibrationLayoutScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const target = useCalibrationTarget();
  const draft = useLayoutDraft();
  const detection = useDetectModuleCount(draft.moduleOptions, draft.setModuleCount);
  const [countOpen, setCountOpen] = useState(false);
  const [bottomPicker, setBottomPicker] = useState<number | null>(null);
  const binCount = computeBinCount(draft.moduleCount);
  const modules = Array.from({ length: draft.moduleCount }, (_, i) => i + 1);
  const bottomRoutes = draft.routes.filter((r) => r.direction === "bottom");
  const heightFor = (binNumber: number) => draft.heights.find((h) => h.binNumber === binNumber)?.height;

  usePreventRemove(draft.isDirty && !draft.isSaving, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const [invalidHeightBinNumbers, setInvalidHeightBinNumbers] = useState<number[]>([]);
  const setHeightValidity = useCallback((binNumber: number, isValid: boolean) => {
    setInvalidHeightBinNumbers((current) => {
      const isListed = current.includes(binNumber);
      if (isValid) return isListed ? current.filter((listed) => listed !== binNumber) : current;
      return isListed ? current : [...current, binNumber];
    });
  }, []);
  const [showsInvalidHeightError, setShowsInvalidHeightError] = useState(false);
  const hasInvalidHeights = invalidHeightBinNumbers.length > 0;

  const save = () => {
    if (hasInvalidHeights) {
      setShowsInvalidHeightError(true);
      return;
    }
    setShowsInvalidHeightError(false);
    if (!draft.isReducing) {
      void draft.save();
      return;
    }
    Alert.alert(
      t("calibration.moduleCount.reduceTitle"),
      t("calibration.moduleCount.reduceDescription", { count: draft.moduleCount }),
      [
        { text: t("cardDetail.cancel"), style: "cancel" },
        { text: t("calibration.moduleCount.reduceConfirm"), style: "destructive", onPress: () => void draft.save() },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <PageHeader title={t("calibration.sections.layout.title")} subtitle={target.device?.name} onBack={() => router.back()} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl, gap: SPACING.lg + SPACING.xs }}
      >
        <OfflineCalibrationCallout />
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("calibration.moduleCount.label")} />
          <Surface style={{ gap: SPACING.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
              <View style={{ flex: 1 }}>
                <SelectField
                  value={t("calibration.moduleCount.value", { count: draft.moduleCount })}
                  placeholder={t("calibration.moduleCount.label")}
                  onPress={() => setCountOpen(true)}
                />
              </View>
              {detection.isSupported ? (
                <Button
                  variant="secondary"
                  label={t("calibration.moduleCount.detect.button")}
                  loading={detection.isDetecting}
                  disabled={!detection.canDetect || draft.isSaving}
                  onPress={() => void detection.detect()}
                />
              ) : null}
            </View>
            <AppText size="xs" tone="secondary">
              {t("calibration.moduleCount.description")}
            </AppText>
            {detection.outcome?.kind === "found" ? (
              <Callout
                tone="success"
                title={t("calibration.moduleCount.detect.found", { count: detection.outcome.count })}
              />
            ) : null}
            {detection.outcome?.kind === "noneFound" ? (
              <Callout tone="warning" title={t("calibration.moduleCount.detect.noneFound")} />
            ) : null}
            {detection.outcome?.kind === "failed" ? (
              <Callout tone="destructive" title={t("calibration.moduleCount.detect.failed")} />
            ) : null}
          </Surface>
        </View>

        <View style={{ gap: SPACING.sm }}>
          <SectionHeader
            title={t("calibration.bins.label")}
            action={
              <Button
                size="sm"
                variant="secondary"
                label={t("calibration.bins.resetToDefaults")}
                disabled={draft.isSaving}
                onPress={draft.resetRoutes}
              />
            }
          />
          <View
            style={{
              borderRadius: SURFACE_RADIUS,
              borderCurve: "continuous",
              overflow: "hidden",
              backgroundColor: colors.background,
              gap: 2,
            }}
          >
            {modules.map((module) => (
              <View key={module} style={{ flexDirection: "row", gap: 2 }}>
                {BIN_SLOTS_PHYSICAL_ORDER.map(({ direction, labelKey }) => {
                  const route = draft.routes.find((r) => r.module === module && r.direction === direction);
                  return (
                    <BinSlot
                      key={direction}
                      label={t(labelKey, { module })}
                      binNumber={route?.binNumber}
                      binCount={binCount}
                      height={route ? heightFor(route.binNumber) : undefined}
                      onBinChange={(bin) => draft.assignSlot(module, direction, bin)}
                      onHeightChange={draft.setHeight}
                      onHeightValidityChange={setHeightValidity}
                    />
                  );
                })}
              </View>
            ))}
          </View>

          {bottomRoutes.length > 0 ? (
            <Surface style={{ gap: SPACING.sm }}>
              <AppText size="2xs" weight="medium" tone="secondary" style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
                {t("calibration.bins.bottomSectionLabel")}
              </AppText>
              {bottomRoutes.map((route) => (
                <View key={route.binNumber} style={{ gap: SPACING.xs }}>
                  <View style={{ flexDirection: "row", gap: SPACING.sm }}>
                    <SelectField
                      label={t("calibration.bins.module")}
                      value={t("calibration.moduleLabel", { module: route.module })}
                      placeholder={t("calibration.bins.module")}
                      onPress={() => setBottomPicker(route.binNumber)}
                    />
                    <BinSlot
                      label={t("calibration.binLabel", { bin: route.binNumber })}
                      binNumber={route.binNumber}
                      binCount={binCount}
                      height={heightFor(route.binNumber)}
                      onBinChange={(bin) => draft.assignSlot(route.module, "bottom", bin)}
                      onHeightChange={draft.setHeight}
                      onHeightValidityChange={setHeightValidity}
                    />
                  </View>
                  <OptionSheet
                    visible={bottomPicker === route.binNumber}
                    title={t("calibration.bins.module")}
                    options={modules.map((m) => ({ value: String(m), label: t("calibration.moduleLabel", { module: m }) }))}
                    selected={[String(route.module)]}
                    onSelect={(value) => {
                      setBottomPicker(null);
                      draft.setBottomModule(route.binNumber, Number(value));
                    }}
                    onClose={() => setBottomPicker(null)}
                  />
                </View>
              ))}
            </Surface>
          ) : null}
        </View>
      </ScrollView>
      <SaveBar
        visible={draft.isDirty}
        saving={draft.isSaving}
        onSave={save}
        onDiscard={draft.discard}
        errorMessage={
          showsInvalidHeightError && hasInvalidHeights
            ? t("calibration.bins.customHeightBlocksSave", {
                bins: [...invalidHeightBinNumbers].sort((first, second) => first - second).join(", "),
              })
            : draft.saveError
              ? t("calibration.layoutSaveFailed")
              : undefined
        }
      />
      <OptionSheet
        visible={countOpen}
        title={t("calibration.moduleCount.label")}
        options={draft.moduleOptions.map((n) => ({ value: String(n), label: t("calibration.moduleCount.value", { count: n }) }))}
        selected={[String(draft.moduleCount)]}
        onSelect={(value) => {
          setCountOpen(false);
          draft.setModuleCount(Number(value));
        }}
        onClose={() => setCountOpen(false)}
      />
    </KeyboardAvoidingView>
  );
}
