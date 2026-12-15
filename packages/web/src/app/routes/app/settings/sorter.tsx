import { SettingsGroupCard } from "@/components/settings-group-card";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { useScanningSettingsVisibility } from "@/features/companies/api/use-scanning-settings-visibility";
import { OrgSettingSwitchSection } from "@/features/companies/components/org-setting-switch-section";
import { ControlCardsSettingSection } from "@/features/companies/components/scanning-setting-sections";
import { RaspberryPisSettings } from "@/features/raspberry-pis/components/raspberry-pis-settings";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { useTranslation } from "react-i18next";

export default function SettingsSorterPage() {
  const { t } = useTranslation("settings");
  const draft = useOrgSettingsDraft();
  const visibility = useScanningSettingsVisibility();

  return (
    <SettingsSections>
      <SettingsGroupCard>
        {visibility.showsSorterLeds && (
          <OrgSettingSwitchSection
            draft={draft}
            name="scanLedsEnabled"
            heading={t("sorterLeds.heading")}
            description={t("sorterLeds.description")}
            toggleLabel={t("sorterLeds.toggleLabel")}
          />
        )}
        <OrgSettingSwitchSection
          draft={draft}
          name="pauseScanningOnDeploy"
          heading={t("deployPause.heading")}
          description={t("deployPause.description")}
          toggleLabel={t("deployPause.toggleLabel")}
        />
        {visibility.showsControlCards && <ControlCardsSettingSection />}
        {IS_HOSTED_INSTANCE && <RaspberryPisSettings />}
      </SettingsGroupCard>
      <SaveBar show={draft.isDirty} isSaving={draft.isSaving} onSave={draft.save} onDiscard={draft.discard} />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}
