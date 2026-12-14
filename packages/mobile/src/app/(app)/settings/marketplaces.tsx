import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { useMarketplaceSettingsDraft } from "@/features/marketplaces/api/use-marketplace-settings-draft";
import { MarketplaceSettingsSection } from "@/features/marketplaces/components/marketplace-settings-section";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function MarketplacesSettingsScreen() {
  const { t } = useTranslation();
  const draft = useMarketplaceSettingsDraft();
  const canManage = draft.status?.canManage ?? false;

  return (
    <SettingsPage
      title={t("settings.sections.marketplaces.title")}
      isLoading={draft.isLoading}
      isLoadError={draft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad}
      onRetryLoad={draft.retryLoad}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty}
      isSaveBarVisible={canManage && draft.isDirty}
      isSaving={draft.isSaving}
      saveError={draft.saveError}
      onSave={draft.save}
      onDiscard={draft.discard}
    >
      {draft.isUnavailable ? <Callout tone="info" title={t("settings.marketplaces.unavailable")} /> : null}
      {draft.status && !canManage ? <Callout tone="info" title={t("settings.marketplaces.managersOnly")} /> : null}
      {(draft.status?.marketplaces ?? []).map((status) => (
        <MarketplaceSettingsSection
          key={status.marketplace}
          status={status}
          control={draft.control}
          canManage={canManage}
          disabled={draft.isSaving || !canManage}
        />
      ))}
    </SettingsPage>
  );
}
