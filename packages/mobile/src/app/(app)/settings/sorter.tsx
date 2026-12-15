import { useTranslation } from "react-i18next";
import { RaspberryPisSettingsSections } from "@/features/raspberry-pis/components/raspberry-pis-settings-sections";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { DeployPauseSettingSection, SorterLedsSettingSection } from "@/features/settings/components/sorter-setting-sections";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";

export default function SorterSettingsScreen() {
  const { t } = useTranslation();
  const draft = useOrgSettingsDraft();
  return (
    <SettingsPage
      title={t("settings.sections.sorter.title")}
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
      <SorterLedsSettingSection draft={draft} />
      <DeployPauseSettingSection draft={draft} />
      {IS_HOSTED_INSTANCE ? (
        <SettingsSection title={t("settings.raspberryPis.heading")}>
          <RaspberryPisSettingsSections />
        </SettingsSection>
      ) : null}
    </SettingsPage>
  );
}
