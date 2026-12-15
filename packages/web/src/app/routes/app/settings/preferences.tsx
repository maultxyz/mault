import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { AppearanceSettingSections } from "@/features/companies/components/appearance-setting-sections";

export default function SettingsPreferencesPage() {
  const draft = useOrgSettingsDraft();

  return (
    <SettingsSections>
      <AppearanceSettingSections draft={draft} />
      <SaveBar show={draft.isDirty} isSaving={draft.isSaving} onSave={draft.save} onDiscard={draft.discard} />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}
