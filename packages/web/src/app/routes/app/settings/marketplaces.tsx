import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useMarketplaceSettingsDraft } from "@/features/marketplaces/api/use-marketplace-settings-draft";
import { MarketplaceListingsLink } from "@/features/marketplaces/components/marketplace-listings-link";
import { MarketplaceSection } from "@/features/marketplaces/components/marketplace-section";
import { MARKETPLACE_SETTINGS_SKELETON_SECTIONS } from "@/lib/constants/marketplaces";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export default function SettingsMarketplacesPage() {
  const { t } = useTranslation("settings");
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag("marketplaceSync");
  const draft = useMarketplaceSettingsDraft();

  if (billing && !isEnabled) return <Navigate to={SETTINGS_PATHS.general} replace />;

  if (draft.isError) {
    return <LoadErrorCallout message={t("marketplaces.loadFailed")} onRetry={() => void draft.refetch()} />;
  }

  if (draft.isUnavailable) return <Callout variant="info">{t("marketplaces.unavailable")}</Callout>;

  if (!billing || draft.isLoading || !draft.status) {
    return <SettingsSectionsSkeleton sections={MARKETPLACE_SETTINGS_SKELETON_SECTIONS} />;
  }

  const canManage = draft.status.canManage;
  return (
    <SettingsSections>
      <MarketplaceListingsLink />
      {!canManage && <Callout variant="info">{t("marketplaces.managersOnly")}</Callout>}
      {draft.status.marketplaces.map((status) => (
        <MarketplaceSection
          key={status.marketplace}
          status={status}
          control={draft.control}
          canManage={canManage}
          disabled={draft.isSaving || !canManage}
        />
      ))}
      {canManage && (
        <SaveBar show={draft.isDirty} isSaving={draft.isSaving} onSave={draft.save} onDiscard={draft.discard} />
      )}
      <UnsavedChangesGuard isDirty={canManage && draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}
