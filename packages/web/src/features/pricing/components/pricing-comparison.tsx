import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PlanComparisonCell } from "@/features/pricing/components/plan-comparison-cell";
import { PricingGroupLinks } from "@/features/pricing/components/pricing-group-links";
import {
  comparisonGroupId,
  comparisonRowCount,
  onlyDifferentRows,
  planComparisonGroups,
} from "@/features/pricing/lib/plan-comparison";
import { pricingPlansView } from "@/features/pricing/lib/pricing-plans";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import {
  PRICING_COMPARISON_GRID_CLASS,
  PRICING_ONLY_DIFFERENCES_SWITCH_ID,
} from "@/lib/constants/pricing";
import type { PricingComparisonProps } from "@/lib/interfaces/plan-pricing";
import { formatPlanPrice, shownPlanPrice } from "@/lib/plan-price";
import { cn } from "@/lib/utils";
import type { PublicPlanKey } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingComparison({ pricing, interval }: PricingComparisonProps) {
  const { t, i18n } = useTranslation("pricing");
  const { t: tLanding } = useTranslation("landing");
  const [showsOnlyDifferences, setShowsOnlyDifferences] = useState(false);
  const { visiblePlans, highlightedPlan } = pricingPlansView(pricing);
  useScrollToHash({ highlightTarget: false, isReady: pricing !== null });
  const allGroups = planComparisonGroups(pricing, visiblePlans);
  const groups = showsOnlyDifferences ? onlyDifferentRows(allGroups) : allGroups;
  const gridClass = cn("grid", PRICING_COMPARISON_GRID_CLASS[visiblePlans.length]);

  const priceLabel = (plan: PublicPlanKey) => {
    if (!pricing) return <Skeleton className="my-0.5 h-4 w-12" />;
    if (plan === "free") return tLanding("pricing.plans.free.price");
    const { price, isYearly } = shownPlanPrice(pricing.planPrices?.[plan] ?? null, interval);
    if (!price) return "-";
    return `${formatPlanPrice(price, i18n.language)}${tLanding(
      isYearly ? "pricing.perYear" : "pricing.perMonth",
    )}`;
  };

  const planCellClass = (plan: PublicPlanKey) =>
    cn(
      "flex flex-wrap items-center justify-between gap-x-3 px-3 py-3 text-sm @2xs:justify-center @2xs:px-2 @2xs:text-center @2xl:px-3",
      plan === highlightedPlan && "bg-primary/5",
    );

  return (
    <>
      <PricingGroupLinks groupKeys={groups.map(({ key }) => key)} />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <Switch
            id={PRICING_ONLY_DIFFERENCES_SWITCH_ID}
            checked={showsOnlyDifferences}
            disabled={!pricing}
            onCheckedChange={setShowsOnlyDifferences}
          />
          <Label htmlFor={PRICING_ONLY_DIFFERENCES_SWITCH_ID}>
            {t("comparison.onlyDifferences")}
          </Label>
        </div>
        <p role="status" className="text-sm text-foreground/70 tabular-nums">
          {pricing
            ? t("comparison.shownCount", {
                shown: comparisonRowCount(groups),
                total: comparisonRowCount(allGroups),
              })
            : t("comparison.loading")}
        </p>
      </div>
      <div className="@container mt-4">
        <div
          role="table"
          aria-label={t("comparison.heading")}
          aria-busy={!pricing}
          className="rounded-lg border"
        >
          <div
            role="rowgroup"
            className="sticky top-14 z-10 rounded-t-lg border-b bg-background/95 backdrop-blur-sm @max-2xs:sr-only"
          >
            <div role="row" className={gridClass}>
              <div
                role="columnheader"
                className="flex items-end px-3 py-3 text-sm font-medium text-foreground/70 @max-2xl:sr-only"
              >
                {t("comparison.feature")}
              </div>
              {visiblePlans.map((plan) => (
                <div
                  key={plan}
                  role="columnheader"
                  className={cn(planCellClass(plan), "flex-col gap-0.5")}
                >
                  <span className="font-heading text-sm font-semibold @2xl:text-base">
                    {tLanding(`pricing.plans.${plan}.name`)}
                  </span>
                  <div className="text-xs text-foreground/70 @sm:text-sm">{priceLabel(plan)}</div>
                </div>
              ))}
            </div>
          </div>
          {groups.map((group) => (
            <div
              key={group.key}
              role="rowgroup"
              id={comparisonGroupId(group.key)}
              className="scroll-mt-14 last:[&>[role=row]:last-child]:border-b-0 @2xs:scroll-mt-31"
            >
              <div role="row" className="border-b bg-foreground/6">
                <div
                  role="rowheader"
                  aria-colspan={visiblePlans.length + 1}
                  className="px-3 py-2.5 font-heading text-sm font-semibold"
                >
                  {t(`comparison.groups.${group.key}`)}
                </div>
              </div>
              {group.rows.map((row) => (
                <div key={row.key} role="row" className={cn(gridClass, "border-b")}>
                  <div
                    role="rowheader"
                    className="px-3 py-3 text-sm wrap-break-word hyphens-auto @max-2xl:col-span-full @max-2xl:pb-0"
                  >
                    <span className="block font-medium">
                      {t(`comparison.rows.${row.key}.title`)}
                    </span>
                    <span className="mt-0.5 block max-w-2xl text-foreground/70">
                      {t(`comparison.rows.${row.key}.description`)}
                    </span>
                  </div>
                  {row.values.map((value, index) => (
                    <div
                      key={visiblePlans[index]}
                      role="cell"
                      className={planCellClass(visiblePlans[index])}
                    >
                      <span aria-hidden className="text-foreground/70 @2xs:hidden">
                        {tLanding(`pricing.plans.${visiblePlans[index]}.name`)}
                      </span>
                      <PlanComparisonCell value={value} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
