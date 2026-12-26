import { PRICING_COMPARISON_ID } from "@/lib/constants/pricing";
import type { PlanComparisonGroupValues, PlanComparisonValue, PublicPricing } from "@/lib/interfaces/plan-pricing";
import { planLimitValue } from "@/lib/plan-bullets";
import {
  PLAN_COMPARISON_GROUPS,
  unreleasedPlanComparisonRows,
  type PlanComparisonRow,
  type PublicPlanKey,
} from "@magic-vault/shared";

function planComparisonValue(
  { planFeature, planLimit }: PlanComparisonRow,
  plan: PublicPlanKey,
  pricing: PublicPricing | null,
): PlanComparisonValue {
  if (!pricing) return "loading";
  const { plans, maxConnectedSorters } = pricing;
  if (planFeature) return plans[plan].features[planFeature];
  if (!planLimit) return true;
  const limit = planLimitValue(plans[plan], planLimit, maxConnectedSorters);
  if (limit === null) return "unlimited";
  return limit === 0 ? false : limit;
}

export function planComparisonGroups(
  pricing: PublicPricing | null,
  visiblePlans: readonly PublicPlanKey[],
): PlanComparisonGroupValues[] {
  const hiddenRows =
    pricing?.unreleasedComparisonRows ?? unreleasedPlanComparisonRows(() => false);
  return PLAN_COMPARISON_GROUPS.map((group) => ({
    key: group.key,
    rows: group.rows
      .filter((row) => !hiddenRows.includes(row.key))
      .map((row) => {
        const values = visiblePlans.map((plan) => planComparisonValue(row, plan, pricing));
        return { key: row.key, values, isDifferent: new Set(values).size > 1 };
      }),
  })).filter((group) => group.rows.length > 0);
}

export function onlyDifferentRows(
  groups: readonly PlanComparisonGroupValues[],
): PlanComparisonGroupValues[] {
  return groups
    .map((group) => ({ ...group, rows: group.rows.filter((row) => row.isDifferent) }))
    .filter((group) => group.rows.length > 0);
}

export function comparisonRowCount(groups: readonly PlanComparisonGroupValues[]): number {
  return groups.reduce((count, group) => count + group.rows.length, 0);
}

export function comparisonGroupId(groupKey: string): string {
  return `${PRICING_COMPARISON_ID}-${groupKey}`;
}
