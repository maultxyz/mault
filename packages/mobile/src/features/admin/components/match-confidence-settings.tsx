import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SwitchRow } from "@/components/ui/switch-row";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { MatchConfidenceSettingsProps } from "@/lib/interfaces/admin-staff";

export function MatchConfidenceSettings({ control, onRestoreDefaults }: MatchConfidenceSettingsProps) {
  const { t } = useTranslation();
  return (
    <SettingsSection
      title={t("admin.appSettings.matchConfidence.heading")}
      description={t("admin.appSettings.matchConfidence.description")}
    >
      <Controller
        control={control}
        name="showsMatchConfidence"
        render={({ field }) => (
          <SwitchRow
            title={t("admin.appSettings.matchConfidence.label")}
            description={t("admin.appSettings.matchConfidence.hint")}
            value={field.value}
            onValueChange={field.onChange}
          />
        )}
      />
      <Button
        variant="ghost"
        icon="restore"
        label={t("admin.appSettings.restoreDefaults")}
        accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", {
          section: t("admin.appSettings.matchConfidence.heading"),
        })}
        onPress={onRestoreDefaults}
      />
    </SettingsSection>
  );
}
