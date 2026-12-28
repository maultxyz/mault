import { usePriceWarningsEnabled } from "@/features/business/api/use-price-warnings";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PricingAutoRepriceSwitch } from "@/features/business/components/pricing-auto-reprice-switch";
import { PricingHoldSwitch } from "@/features/business/components/pricing-hold-switch";
import { PricingPanel, PricingPanelStage } from "@/features/business/components/pricing-panel";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingSchedulePanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const isPriceWarningsEnabled = usePriceWarningsEnabled();
  const canHoldPrices = useFeatureFlag("priceChangeApprovals");
  const { businessDraft } = drafts;
  const disabled = businessDraft.isSaving || !businessDraft.canManage;
  return (
    <PricingPanel
      heading={t("pricingWorkspace.views.schedule")}
      description={t("pricingWorkspace.schedule.description")}
    >
      <PricingPanelStage heading={t("pricingWorkspace.schedule.nightly")}>
        <PricingAutoRepriceSwitch control={businessDraft.control} disabled={disabled} />
      </PricingPanelStage>
      {isPriceWarningsEnabled && (
        <PricingPanelStage heading={t("priceWarnings.settings.heading")}>
          <PriceWarningSettingsFields control={businessDraft.control} disabled={disabled} />
        </PricingPanelStage>
      )}
      {isPriceWarningsEnabled && canHoldPrices && (
        <PricingPanelStage heading={t("pricingWorkspace.schedule.approvals")}>
          <PricingHoldSwitch control={businessDraft.control} disabled={disabled} />
        </PricingPanelStage>
      )}
    </PricingPanel>
  );
}
