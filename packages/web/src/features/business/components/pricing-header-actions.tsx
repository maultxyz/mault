import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessTour } from "@/features/business/components/business-tour";
import { PricingRepriceButton } from "@/features/business/components/pricing-reprice-button";
import { PRICING_RULES_TOUR } from "@/features/business/lib/business-tours";
import { formatShortDate } from "@/lib/format";
import type { PricingHeaderActionsProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingHeaderActions({ canReprice, isDirty, isLoading }: PricingHeaderActionsProps) {
  const { t } = useTranslation("business");
  const { settings } = useBusinessAccess();
  const lastRepricedAt = settings?.sell.lastRepricedAt;
  return (
    <>
      {canReprice && lastRepricedAt && (
        <span className="px-1 text-xs text-foreground/70 tabular-nums max-xl:hidden">
          {t("pricingWorkspace.status.lastRepriced", { date: formatShortDate(lastRepricedAt) })}
        </span>
      )}
      <BusinessTour tour={PRICING_RULES_TOUR} />
      {canReprice && <PricingRepriceButton isDirty={isDirty} isLoading={isLoading} />}
    </>
  );
}
