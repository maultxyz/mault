import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { PricingPlanCard } from "@/features/pricing/components/pricing-plan-card";
import { pricingPlansView } from "@/features/pricing/lib/pricing-plans";
import { PRICING_GRID_COLUMNS_CLASS } from "@/lib/constants/pricing";
import type { PricingPlansProps } from "@/lib/interfaces/plan-pricing";
import { cn } from "@/lib/utils";
import { BILLING_INTERVALS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PricingPlans({
  pricing,
  interval,
  onIntervalChange,
  linksToComparison,
}: PricingPlansProps) {
  const { t } = useTranslation("landing");
  const { plans, planPrices, maxConnectedSorters, unreleasedPlanKeys } = pricing;
  const { visiblePlans, highlightedPlan, hasYearlyPrices } = pricingPlansView(pricing);

  return (
    <>
      {hasYearlyPrices && (
        <div className="mb-6 flex justify-center">
          <ButtonGroup aria-label={t("pricing.intervals.label")}>
            {BILLING_INTERVALS.map((value) => (
              <Button
                key={value}
                variant={interval === value ? "default" : "outline"}
                size="lg"
                aria-pressed={interval === value}
                onClick={() => onIntervalChange(value)}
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
            linksToComparison={linksToComparison}
          />
        ))}
      </div>
    </>
  );
}
