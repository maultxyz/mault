import { MarketingSection } from "@/components/marketing-section";
import { usePublicPricing } from "@/features/pricing/api/use-public-pricing";
import { PricingComparison } from "@/features/pricing/components/pricing-comparison";
import { PricingLoadError } from "@/features/pricing/components/pricing-load-error";
import { PricingPlans } from "@/features/pricing/components/pricing-plans";
import {
  PricingComparisonSkeleton,
  PricingPlansSkeleton,
} from "@/features/pricing/components/pricing-skeleton";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import { PRICING_COMPARISON_ID } from "@/lib/constants/pricing";
import { DEFAULT_BILLING_INTERVAL, type BillingInterval } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingDetails() {
  const { t } = useTranslation("pricing");
  const pricingState = usePublicPricing();
  const [interval, setBillingInterval] = useState<BillingInterval>(DEFAULT_BILLING_INTERVAL);
  const isLoading = pricingState.status === "loading";

  return (
    <>
      <section className={MARKETING_CONTAINER_CLASS} aria-busy={isLoading}>
        <h2 className="sr-only">{t("plansHeading")}</h2>
        {isLoading && <PricingPlansSkeleton />}
        {pricingState.status === "failed" && <PricingLoadError />}
        {pricingState.status === "loaded" && (
          <PricingPlans
            pricing={pricingState.pricing}
            interval={interval}
            onIntervalChange={setBillingInterval}
          />
        )}
      </section>
      {pricingState.status !== "failed" && (
        <MarketingSection
          id={PRICING_COMPARISON_ID}
          heading={t("comparison.heading")}
          subtitle={t("comparison.subtitle")}
        >
          {pricingState.status === "loaded" ? (
            <PricingComparison pricing={pricingState.pricing} interval={interval} />
          ) : (
            <PricingComparisonSkeleton />
          )}
        </MarketingSection>
      )}
    </>
  );
}
