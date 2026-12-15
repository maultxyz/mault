import { useTranslation } from "react-i18next";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { AppearanceSettingsSection } from "@/features/settings/components/appearance-settings-section";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function PreferencesSettingsScreen() {
  const { t } = useTranslation();
  const draft = useOrgSettingsDraft();
  return (
    <SettingsPage
      title={t("settings.sections.preferences.title")}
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
    </SettingsPage>
  );
}
