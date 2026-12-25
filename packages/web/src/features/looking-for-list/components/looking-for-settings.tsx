import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SaveBar } from "@/components/save-bar";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBilling } from "@/features/billing/api/use-billing";
import { useLookingForListDraft } from "@/features/looking-for-list/api/use-looking-for-list-draft";
import { useLookingForPageEnabled } from "@/features/looking-for-list/api/use-looking-for-page-enabled";
import { LookingForListSection } from "@/features/looking-for-list/components/looking-for-list-section";
import {
  LOOKING_FOR_PATH,
  LOOKING_FOR_SETTINGS_SKELETON_SECTIONS,
} from "@/lib/constants/looking-for-list";
import { IconListSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LookingForSettings() {
  const { t } = useTranslation("org-profile");
  const isPageEnabled = useLookingForPageEnabled();
  if (!isPageEnabled) return <LookingForListSettings />;

  return (
    <SettingsSections>
      <SettingsSection
        heading={t("lookingFor.heading")}
        description={t("lookingFor.page.description")}
        action={
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to={LOOKING_FOR_PATH} />}
          >
            <IconListSearch />
            {t("lookingFor.page.open")}
          </Button>
        }
      />
    </SettingsSections>
  );
}

function LookingForListSettings() {
  const { t } = useTranslation("org-profile");
  const { billing } = useBilling();
  const draft = useLookingForListDraft();

  if (draft.isError) {
    return (
      <LoadErrorCallout
        message={t("lookingFor.errors.loadFailed")}
        onRetry={() => void draft.refetch()}
      />
    );
  }

  if (!billing || draft.isLoading || !draft.settings) {
    return <SettingsSectionsSkeleton sections={LOOKING_FOR_SETTINGS_SKELETON_SECTIONS} />;
  }

  return (
    <SettingsSections>
      {!draft.canEdit && <Callout variant="info">{t("lookingFor.managersOnly")}</Callout>}
      <LookingForListSection
        control={draft.control}
        disabled={draft.isSaving || !draft.canEdit}
        canEdit={draft.canEdit}
      />
      {draft.canEdit && (
        <SaveBar
          show={draft.isDirty}
          isSaving={draft.isSaving}
          onSave={draft.save}
          onDiscard={draft.discard}
        />
      )}
      <UnsavedChangesGuard isDirty={draft.canEdit && draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}
