import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { usePublicEventsEnabled } from "@/features/org-events/api/use-public-events-enabled";
import { OrgEventsSettings } from "@/features/org-events/components/org-events-settings";
import { useOrgProfileDraft } from "@/features/org-profile/api/use-org-profile-draft";
import { OrgProfileSettingsSections } from "@/features/org-profile/components/org-profile-settings-sections";
import { useSettingsRegroupEnabled } from "@/features/settings/api/use-settings-regroup-enabled";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function ProfilePageSettingsScreen() {
  const { t } = useTranslation();
  const draft = useOrgProfileDraft();
  const isPublicEventsEnabled = usePublicEventsEnabled();
  if (useSettingsRegroupEnabled()) return <Redirect href="/settings/public-page" />;
  return (
    <SettingsPage
      title={t("settings.sections.profilePage.title")}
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
      <OrgProfileSettingsSections draft={draft} />
      {isPublicEventsEnabled ? (
        <OrgEventsSettings canEdit={draft.canEdit} isProfilePublished={draft.savedProfile?.isPublished === true} />
      ) : null}
    </SettingsPage>
  );
}
