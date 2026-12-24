import { BuylistSettings } from "@/features/business/components/buylist-settings";
import { PricingPanel } from "@/features/business/components/pricing-panel";
import type { PricingDraftsProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingBuyPanel({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const { businessDraft } = drafts;
  return (
    <PricingPanel
      heading={t("pricingWorkspace.views.buy")}
      description={t("settings.buylist.description")}
    >
      <BuylistSettings
        control={businessDraft.control}
        disabled={businessDraft.isSaving || !businessDraft.canManage}
      />
    </PricingPanel>
  );
}
