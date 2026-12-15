import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useLookingForListDraft } from "@/features/looking-for/api/use-looking-for-list-draft";
import { LookingForSettingsSections } from "@/features/looking-for/components/looking-for-settings-sections";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function LookingForSettingsScreen() {
  const { t } = useTranslation();
  const draft = useLookingForListDraft();
  if (useSettingsRegroupEnabled()) return <Redirect href="/settings/public-page" />;
  return (
    <SettingsPage
      title={t("settings.sections.lookingFor.title")}
      isLoading={draft.isLoading}
      isLoadError={draft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad}
      onRetryLoad={draft.retryLoad}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty}
      isSaveBarVisible={draft.canEdit && draft.isDirty}
      isSaving={draft.isSaving}
      saveError={draft.saveError}
      onSave={draft.save}
      onDiscard={draft.discard}
    >
      <LookingForSettingsSections draft={draft} />
    </SettingsPage>
  );
}
