import { router, usePreventRemove } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { type CalibrationSource, groupDifferences } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";

export default function SorterCalibrationConflictScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { calibrationConflict, resolveCalibrationConflict } = useSorter();
  const lastConflictRef = useRef(calibrationConflict);
  if (calibrationConflict) lastConflictRef.current = calibrationConflict;
  const conflict = lastConflictRef.current;
  const groups = conflict ? groupDifferences(conflict.differences) : [];

  usePreventRemove(!!calibrationConflict, () => {});

  useEffect(() => {
    if (!calibrationConflict && router.canGoBack()) router.back();
  }, [calibrationConflict]);

  const choose = (source: CalibrationSource) => resolveCalibrationConflict(source);

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("calibration.storedCalibration.title")} />
      <PinnedActionsLayout
        actions={
          <>
            <Button size="lg" label={t("calibration.storedCalibration.useApp")} onPress={() => choose("app")} />
            <Button
              size="lg"
              variant="secondary"
              label={t("calibration.storedCalibration.useSorter")}
              onPress={() => choose("device")}
            />
          </>
        }
      >
        <AppText tone="secondary">
          {t("calibration.storedCalibration.description", { name: conflict?.deviceName ?? "" })}
        </AppText>
        {groups.map(([moduleNumber, differences]) => (
          <View key={moduleNumber ?? "feeder"} style={{ gap: SPACING.sm }}>
            <SectionHeader
              title={
                moduleNumber === null
                  ? t("calibration.storedCalibration.feeder")
                  : t("calibration.storedCalibration.module", { module: moduleNumber })
              }
            />
            <Surface style={{ gap: SPACING.md }}>
              <View accessible={false} style={{ flexDirection: "row", gap: SPACING.sm }}>
                <AppText size="xs" tone="secondary" weight="medium" style={{ flex: 2 }}>
                  {t("calibration.storedCalibration.setting")}
                </AppText>
                <AppText size="xs" tone="secondary" weight="medium" style={{ flex: 1, textAlign: "right" }}>
                  {t("calibration.storedCalibration.app")}
                </AppText>
                <AppText size="xs" tone="secondary" weight="medium" style={{ flex: 1, textAlign: "right" }}>
                  {t("calibration.storedCalibration.sorter")}
                </AppText>
              </View>
              {differences.map((difference) => {
                const label = t(`calibration.storedCalibration.fields.${difference.field}`);
                return (
                  <View
                    key={difference.field}
                    accessible
                    accessibilityLabel={t("calibration.storedCalibration.rowLabel", {
                      setting: label,
                      app: difference.appValue,
                      sorter: difference.deviceValue,
                    })}
                    style={{ flexDirection: "row", gap: SPACING.sm }}
                  >
                    <AppText style={{ flex: 2 }}>{label}</AppText>
                    <AppText style={{ flex: 1, textAlign: "right" }}>{difference.appValue}</AppText>
                    <AppText style={{ flex: 1, textAlign: "right" }}>{difference.deviceValue}</AppText>
                  </View>
                );
              })}
            </Surface>
          </View>
        ))}
        <AppText size="xs" tone="secondary">
          {t("calibration.storedCalibration.hint")}
        </AppText>
      </PinnedActionsLayout>
    </View>
  );
}
