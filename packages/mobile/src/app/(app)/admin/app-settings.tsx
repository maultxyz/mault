import { zodResolver } from "@hookform/resolvers/zod";
import {
  APP_SETTINGS_SECTION_FIELDS,
  appSettingsFormSchema,
  appSettingsFromFormValues,
  appSettingsToFormValues,
  EMPTY_APP_SETTINGS_FORM,
  SHARE_LINK_LENGTH_OPTION_FIELDS,
  STORAGE_LOCATIONS_PER_ORG_MAX,
  type AppSettingsFormValues,
  type AppSettingsSection,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { NumberTextField } from "@/components/ui/number-text-field";
import { TextField } from "@/components/ui/text-field";
import { appSettingsQueryOptions, saveAppSettings } from "@/features/admin/api/staff";
import { DataSectionSettings } from "@/features/admin/components/data-section-settings";
import { MatchConfidenceSettings } from "@/features/admin/components/match-confidence-settings";
import { ShortLinkDomainSettings } from "@/features/admin/components/short-link-domain-settings";
import { StaffToolsGate } from "@/features/admin/components/staff-tools-gate";
import { VisionWorkSettings } from "@/features/admin/components/vision-work-settings";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { SPACING } from "@/lib/constants/theme";
import { errorMessageWithReason } from "@/lib/error-reason";
import { translateFormErrorMessage } from "@/lib/form-validation";

function AppSettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const settings = useQuery(appSettingsQueryOptions);
  const savedValues = useMemo(
    () => (settings.data ? appSettingsToFormValues(settings.data.settings) : EMPTY_APP_SETTINGS_FORM),
    [settings.data],
  );
  const form = useForm<AppSettingsFormValues>({
    resolver: zodResolver(appSettingsFormSchema),
    defaultValues: EMPTY_APP_SETTINGS_FORM,
    values: savedValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { control, formState, handleSubmit, reset, setValue } = form;
  const save = useMutation({
    mutationFn: (values: AppSettingsFormValues) => saveAppSettings(appSettingsFromFormValues(values)),
    onSuccess: (saved) => {
      queryClient.setQueryData(appSettingsQueryOptions.queryKey, saved);
      reset(appSettingsToFormValues(saved.settings), DISCARD_RESET_OPTIONS);
      void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
    },
  });

  const restoreDefaults = (section: AppSettingsSection) => {
    if (!settings.data) return;
    const defaults = appSettingsToFormValues(settings.data.defaults);
    for (const fieldName of APP_SETTINGS_SECTION_FIELDS[section]) {
      setValue(fieldName, defaults[fieldName], { shouldDirty: true, shouldValidate: true });
    }
  };

  return (
    <SettingsPage
      title={t("admin.sections.appSettings.title")}
      subtitle={t("admin.sections.appSettings.subtitle")}
      isLoading={settings.isPending}
      isLoadError={settings.isError && !settings.data}
      isRetryingLoad={settings.isFetching}
      onRetryLoad={() => void settings.refetch()}
      onRefresh={() => settings.refetch()}
      isDirty={formState.isDirty}
      isSaving={save.isPending}
      saveError={save.isError}
      saveErrorMessage={errorMessageWithReason(t("admin.appSettings.saveFailed"), save.error, t)}
      onSave={() => void handleSubmit((values) => save.mutate(values))()}
      onDiscard={() => {
        save.reset();
        reset(savedValues, DISCARD_RESET_OPTIONS);
      }}
    >
      <SettingsSection
        title={t("admin.appSettings.shareLinkLengths.heading")}
        description={t("admin.appSettings.shareLinkLengths.description")}
      >
        {SHARE_LINK_LENGTH_OPTION_FIELDS.map(({ name, copyKey, maxValue, maxOptions }) => (
          <View key={name} style={{ gap: SPACING.xs }}>
            <Controller
              control={control}
              name={name}
              render={({ field, fieldState }) => (
                <TextField
                  label={t(`admin.appSettings.shareLinkLengths.fields.${copyKey}.label`)}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  keyboardType="numbers-and-punctuation"
                  autoCorrect={false}
                  returnKeyType="done"
                  error={translateFormErrorMessage(t, fieldState.error?.message)}
                />
              )}
            />
            <AppText size="xs" tone="secondary">
              {t(`admin.appSettings.shareLinkLengths.fields.${copyKey}.description`, { maxOptions, max: maxValue })}
            </AppText>
          </View>
        ))}
        <Button
          variant="ghost"
          icon="restore"
          label={t("admin.appSettings.restoreDefaults")}
          accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", {
            section: t("admin.appSettings.shareLinkLengths.heading"),
          })}
          onPress={() => restoreDefaults("shareLinks")}
        />
      </SettingsSection>
      {billing?.featureFlags?.shortLinkDomainChoice && settings.data && settings.data.shortLinkBaseUrls.length > 1 ? (
        <ShortLinkDomainSettings
          control={control}
          shortLinkBaseUrls={settings.data.shortLinkBaseUrls}
          onRestoreDefaults={() => restoreDefaults("shortLinkDomains")}
        />
      ) : null}
      <SettingsSection title={t("admin.appSettings.limits.heading")} description={t("admin.appSettings.limits.description")}>
        <Controller
          control={control}
          name="storageLocationsPerOrg"
          render={({ field, fieldState }) => (
            <NumberTextField
              label={t("admin.appSettings.limits.fields.storageLocationsPerOrg.label")}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(value) => field.onChange(value ?? Number.NaN)}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="xs" tone="secondary">
          {t("admin.appSettings.limits.fields.storageLocationsPerOrg.description", { max: STORAGE_LOCATIONS_PER_ORG_MAX })}
        </AppText>
        <Button
          variant="ghost"
          icon="restore"
          label={t("admin.appSettings.restoreDefaults")}
          accessibilityLabel={t("admin.appSettings.restoreDefaultsFor", { section: t("admin.appSettings.limits.heading") })}
          onPress={() => restoreDefaults("limits")}
        />
      </SettingsSection>
      {billing?.featureFlags?.dataSectionSwitches && settings.data ? (
        <DataSectionSettings
          control={control}
          savedDataSections={settings.data.settings.dataSections}
          onRestoreDefaults={() => restoreDefaults("dataSections")}
        />
      ) : null}
      {billing?.featureFlags?.clientVisionWork ? (
        <VisionWorkSettings control={control} onRestoreDefaults={() => restoreDefaults("visionWork")} />
      ) : null}
      {billing?.featureFlags?.matchConfidenceSetting ? (
        <MatchConfidenceSettings control={control} onRestoreDefaults={() => restoreDefaults("matchConfidence")} />
      ) : null}
    </SettingsPage>
  );
}

export default function AdminAppSettingsRoute() {
  return (
    <StaffToolsGate requiresPlatformAdmin>
      <AppSettingsScreen />
    </StaffToolsGate>
  );
}
