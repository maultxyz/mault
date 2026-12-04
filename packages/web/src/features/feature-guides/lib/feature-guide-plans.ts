import { planLimitValue } from "@/lib/plan-bullets";
import type {
  FeatureGuide,
  FeatureGuidePlanAvailability,
  FeatureGuidePlanBadge,
} from "@/lib/interfaces/feature-guides";
import {
  PUBLIC_PLAN_KEYS,
  type PlanFeatureKey,
  type PlanLimitKey,
  type PublicPlanKey,
} from "@magic-vault/shared";

function plansWithFeature(
  feature: PlanFeatureKey,
  availability: FeatureGuidePlanAvailability,
): PublicPlanKey[] {
  if (availability.unreleasedPlanKeys.includes(feature)) return [];
  return PUBLIC_PLAN_KEYS.filter((plan) => availability.configs[plan].features[feature]);
}

function planLimits(
  limit: PlanLimitKey,
  availability: FeatureGuidePlanAvailability,
): (number | null)[] {
  return PUBLIC_PLAN_KEYS.map((plan) =>
    planLimitValue(availability.configs[plan], limit, availability.maxConnectedSorters),
  );
}

export function paidPlansAddingExtras(
  guide: FeatureGuide,
  availability: FeatureGuidePlanAvailability,
): PublicPlanKey[] {
  const { paidExtraFeature } = guide;
  if (!paidExtraFeature) return [];
  const plans = plansWithFeature(paidExtraFeature, availability);
  return plans.includes("free") ? [] : plans;
}

export function featureGuidePlanBadge(
  guide: FeatureGuide,
  availability: FeatureGuidePlanAvailability,
): FeatureGuidePlanBadge | null {
  const { planFeature, planLimit } = guide;
  const isFeatureTracked =
    planFeature !== undefined && !availability.unreleasedPlanKeys.includes(planFeature);
  if (isFeatureTracked) {
    const lowestPlan = plansWithFeature(planFeature, availability)[0];
    if (!lowestPlan) return null;
    if (lowestPlan !== "free") return { kind: "requiresPlan", plan: lowestPlan };
  }

  const isLimitTracked =
    planLimit !== undefined && !availability.unreleasedPlanKeys.includes(planLimit);
  if (isLimitTracked) {
    const limits = planLimits(planLimit, availability);
    const lowestPlanIndex = limits.findIndex((limit) => limit !== 0);
    if (lowestPlanIndex < 0) return null;
    const lowestPlan = PUBLIC_PLAN_KEYS[lowestPlanIndex];
    if (lowestPlan !== "free") return { kind: "requiresPlan", plan: lowestPlan };
    if (new Set(limits).size > 1) return { kind: "moreOnPaidPlans" };
  }

  return paidPlansAddingExtras(guide, availability).length > 0
    ? { kind: "moreOnPaidPlans" }
    : null;
}
