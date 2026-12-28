import { MarketingSection } from "@/components/marketing-section";
import { usePublicPricing } from "@/features/pricing/api/use-public-pricing";
import { PricingLoadError } from "@/features/pricing/components/pricing-load-error";
import { PricingPlans } from "@/features/pricing/components/pricing-plans";
import { PricingPlansSkeleton } from "@/features/pricing/components/pricing-skeleton";
import { DEFAULT_BILLING_INTERVAL, type BillingInterval } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LandingPricing() {
  const { t } = useTranslation("landing");
  const { pricingState, retry } = usePublicPricing();
  const [interval, setBillingInterval] = useState<BillingInterval>(DEFAULT_BILLING_INTERVAL);

  return (
    <MarketingSection id="pricing" heading={t("pricing.heading")} subtitle={t("pricing.subtitle")}>
      <div aria-busy={pricingState.status === "loading"}>
        {pricingState.status === "loading" && <PricingPlansSkeleton />}
        {pricingState.status === "failed" && (
          <PricingLoadError isRetrying={pricingState.isRetrying} onRetry={retry} />
        )}
        {pricingState.status === "loaded" && (
          <PricingPlans
            pricing={pricingState.pricing}
            interval={interval}
            onIntervalChange={setBillingInterval}
            linksToComparison
          />
        )}
      </div>
    </MarketingSection>
  );
}
