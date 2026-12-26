import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { usePublicPricing } from "@/features/landing/api/use-public-pricing";
import { PricingComparison } from "@/features/landing/components/pricing-comparison";
import { PricingPlanCard } from "@/features/landing/components/pricing-plan-card";
import { PricingSkeleton } from "@/features/landing/components/pricing-skeleton";
import {
  PRICING_FALLBACK_HIGHLIGHTED_PLAN,
  PRICING_GRID_COLUMNS_CLASS,
  PRICING_HIGHLIGHTED_PLAN,
} from "@/lib/constants/pricing";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import type { LandingPricingPlansProps } from "@/lib/interfaces/landing";
import { cn } from "@/lib/utils";
import {
  BILLING_INTERVALS,
  DEFAULT_BILLING_INTERVAL,
  PAID_PLAN_KEYS,
  PUBLIC_PLAN_KEYS,
  type BillingInterval,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function LandingPricingPlans({ pricing }: LandingPricingPlansProps) {
  const { t } = useTranslation("landing");
  const { plans, planPrices, maxConnectedSorters, unreleasedPlanKeys } = pricing;
  const [interval, setBillingInterval] = useState<BillingInterval>(
    DEFAULT_BILLING_INTERVAL,
  );
  const visiblePlans = PUBLIC_PLAN_KEYS.filter(
    (plan) =>
      plan === "free" ||
      !planPrices ||
      !!planPrices[plan].month ||
      !!planPrices[plan].year,
  );
  const highlightedPlan = visiblePlans.some(
    (plan) => plan === PRICING_HIGHLIGHTED_PLAN,
  )
    ? PRICING_HIGHLIGHTED_PLAN
    : PRICING_FALLBACK_HIGHLIGHTED_PLAN;
  const hasYearly =
    !!planPrices &&
    PAID_PLAN_KEYS.some(
      (plan) => !!planPrices[plan].month && !!planPrices[plan].year,
    );

  return (
    <>
      {hasYearly && (
        <div className="mt-8 flex justify-center">
          <ButtonGroup aria-label={t("pricing.intervals.label")}>
            {BILLING_INTERVALS.map((value) => (
              <Button
                key={value}
                variant={interval === value ? "default" : "outline"}
                size="lg"
                aria-pressed={interval === value}
                onClick={() => setBillingInterval(value)}
              >
                {t(`pricing.intervals.${value}`)}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      )}

      <div
        className={cn(
          "grid overflow-hidden rounded-2xl border max-md:divide-y md:divide-x",
          PRICING_GRID_COLUMNS_CLASS[visiblePlans.length],
          hasYearly ? "mt-6" : "mt-10",
        )}
      >
        {visiblePlans.map((plan) => (
          <PricingPlanCard
            key={plan}
            plan={plan}
            settings={plans[plan]}
            maxConnectedSorters={maxConnectedSorters}
            prices={plan === "free" ? null : (planPrices?.[plan] ?? null)}
            interval={interval}
            emphasized={plan === highlightedPlan}
            unreleasedPlanKeys={unreleasedPlanKeys}
          />
        ))}
      </div>

      <PricingComparison
        plans={visiblePlans}
        configs={plans}
        maxConnectedSorters={maxConnectedSorters}
        highlightedPlan={highlightedPlan}
        planPrices={planPrices}
        interval={interval}
        unreleasedPlanKeys={unreleasedPlanKeys}
      />
    </>
  );
}

export function LandingPricing() {
  const { t } = useTranslation("landing");
  const pricingState = usePublicPricing();

  return (
    <section id="pricing" className={cn(MARKETING_CONTAINER_CLASS, "scroll-mt-14 py-16 md:py-24")} aria-busy={pricingState.status === "loading"}>
        <MarketingSectionHeader
          heading={t("pricing.heading")}
          subtitle={t("pricing.subtitle")}
        />

        {pricingState.status === "loading" && <PricingSkeleton />}
        {pricingState.status === "failed" && (
          <div role="alert" className="mx-auto mt-10 max-w-xl">
            <Callout variant="error">{t("pricing.loadFailed")}</Callout>
          </div>
        )}
        {pricingState.status === "loaded" && (
          <LandingPricingPlans pricing={pricingState.pricing} />
        )}
    </section>
  );
}
