import { VISION_WORK_KINDS, VISION_WORK_LOCATIONS, type VisionWorkLocation } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { SPACING } from "@/lib/constants/theme";
import type { VisionWorkSettingsProps } from "@/lib/interfaces/admin-staff";

export function VisionWorkSettings({ control, onRestoreDefaults }: VisionWorkSettingsProps) {
  const { t } = useTranslation();
  const options = VISION_WORK_LOCATIONS.map((location) => ({
    value: location,
    label: t(`admin.appSettings.visionWork.locations.${location}`),
  }));
  return (
    <SettingsSection
      title={t("admin.appSettings.visionWork.heading")}
      description={t("admin.appSettings.visionWork.description")}
    >
      {VISION_WORK_KINDS.map((kind) => (
        <View key={kind} style={{ gap: SPACING.sm }}>
          <AppText weight="medium">{t(`admin.appSettings.visionWork.kinds.${kind}.label`)}</AppText>
          <AppText size="xs" tone="secondary">
            {t(`admin.appSettings.visionWork.kinds.${kind}.description`)}
          </AppText>
          <Controller
            control={control}
            name={`visionWork.${kind}`}
            render={({ field }) => (
              <SegmentedControl<VisionWorkLocation> options={options} value={field.value} onChange={field.onChange} />
            )}
          />
        </View>
      ))}
      <Button
        variant="ghost"
        icon="restore"
        label={t("admin.appSettings.restoreDefaults")}
        accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", { section: t("admin.appSettings.visionWork.heading") })}
        onPress={onRestoreDefaults}
      />
    </SettingsSection>
  );
}
