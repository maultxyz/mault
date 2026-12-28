import type { DataSectionKey } from "@magic-vault/shared";
import { useMutation } from "@tanstack/react-query";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { Button } from "@/components/ui/button";
import { SwitchRow } from "@/components/ui/switch-row";
import { useToast } from "@/components/ui/toast-provider";
import { clearDataSection } from "@/features/admin/api/staff";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { ADMIN_DATA_SECTION_KEYS } from "@/lib/constants/admin-staff";
import { SPACING } from "@/lib/constants/theme";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { DataSectionSettingsProps } from "@/lib/interfaces/admin-staff";

export function DataSectionSettings({ control, savedDataSections, onRestoreDefaults }: DataSectionSettingsProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const clear = useMutation({
    mutationFn: clearDataSection,
    onSuccess: () => showToast({ message: t("admin.appSettings.dataSections.clearStarted"), tone: "success" }),
    onError: (error) =>
      showToast({
        message: errorMessageWithReason(t("admin.appSettings.dataSections.clearFailed"), error, t),
        tone: "destructive",
      }),
  });

  const confirmClear = (key: DataSectionKey) =>
    Alert.alert(
      t(`admin.appSettings.dataSections.sections.${key}.clear`),
      t(`admin.appSettings.dataSections.sections.${key}.clearConfirm`),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("admin.appSettings.dataSections.clearConfirmLabel"),
          style: "destructive",
          onPress: () => clear.mutate(key),
        },
      ],
    );

  return (
    <SettingsSection
      title={t("admin.appSettings.dataSections.heading")}
      description={t("admin.appSettings.dataSections.description")}
    >
      {ADMIN_DATA_SECTION_KEYS.map((key) => (
        <View key={key} style={{ gap: SPACING.sm }}>
          <Controller
            control={control}
            name={`dataSections.${key}`}
            render={({ field }) => (
              <SwitchRow
                title={t(`admin.appSettings.dataSections.sections.${key}.label`)}
                description={t(`admin.appSettings.dataSections.sections.${key}.description`)}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
          {savedDataSections[key] ? null : (
            <Button
              variant="secondary"
              icon="trash"
              label={t(`admin.appSettings.dataSections.sections.${key}.clear`)}
              loading={clear.isPending && clear.variables === key}
              disabled={clear.isPending}
              onPress={() => confirmClear(key)}
            />
          )}
        </View>
      ))}
      <Button
        variant="ghost"
        icon="restore"
        label={t("admin.appSettings.restoreDefaults")}
        accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", { section: t("admin.appSettings.dataSections.heading") })}
        onPress={onRestoreDefaults}
      />
    </SettingsSection>
  );
}
