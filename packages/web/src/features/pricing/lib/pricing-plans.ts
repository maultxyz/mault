import {
  PRICING_FALLBACK_HIGHLIGHTED_PLAN,
  PRICING_HIGHLIGHTED_PLAN,
} from "@/lib/constants/pricing";
import type { PricingPlansView, PublicPricing } from "@/lib/interfaces/plan-pricing";
import { PAID_PLAN_KEYS, PUBLIC_PLAN_KEYS } from "@magic-vault/shared";

export function pricingPlansView(pricing: PublicPricing | null): PricingPlansView {
  const planPrices = pricing?.planPrices ?? null;
  const visiblePlans = PUBLIC_PLAN_KEYS.filter(
    (plan) =>
      plan === "free" ||
      !planPrices ||
      !!planPrices[plan].month ||
      !!planPrices[plan].year,
  );
  return {
    visiblePlans,
    highlightedPlan: visiblePlans.some((plan) => plan === PRICING_HIGHLIGHTED_PLAN)
      ? PRICING_HIGHLIGHTED_PLAN
      : PRICING_FALLBACK_HIGHLIGHTED_PLAN,
    hasYearlyPrices:
      !!planPrices &&
      PAID_PLAN_KEYS.some((plan) => !!planPrices[plan].month && !!planPrices[plan].year),
  };
}
