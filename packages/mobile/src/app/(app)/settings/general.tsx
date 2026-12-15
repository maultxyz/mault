import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { AppearanceSettingsSection } from "@/features/settings/components/appearance-settings-section";
import { OrgVisibilitySettingsSections } from "@/features/settings/components/org-visibility-settings-sections";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function GeneralSettingsScreen() {
  const { t } = useTranslation();
  const draft = useOrgSettingsDraft();
  const isRegrouped = useSettingsRegroupEnabled();
  if (isRegrouped) return <Redirect href="/settings/preferences" />;
  return (
    <SettingsPage
      title={t("settings.sections.general.title")}
      isLoading={draft.isLoading}
      isLoadError={draft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad}
      onRetryLoad={draft.retryLoad}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty}
      isSaving={draft.isSaving}
      saveError={draft.saveError}
      onSave={draft.save}
      onDiscard={draft.discard}
    >
      <AppearanceSettingsSection draft={draft} />
      <OrgVisibilitySettingsSections draft={draft} />
    </SettingsPage>
  );
}
