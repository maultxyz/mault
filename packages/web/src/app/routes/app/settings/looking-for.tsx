import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useLookingForListDraft } from "@/features/looking-for-list/api/use-looking-for-list-draft";
import { LookingForListSection } from "@/features/looking-for-list/components/looking-for-list-section";
import { LOOKING_FOR_SETTINGS_SKELETON_SECTIONS } from "@/lib/constants/looking-for-list";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export default function SettingsLookingForPage() {
  const { t } = useTranslation("org-profile");
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag("lookingForList");
  const draft = useLookingForListDraft();

  if (billing && !isEnabled) return <Navigate to={SETTINGS_PATHS.general} replace />;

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
