import {
  MAX_CONNECTED_SORTERS,
  unreleasedPlanComparisonRows,
  unreleasedPlanKeys,
  type FeatureFlagKey,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { PUBLIC_PRICING_CACHE_CONTROL } from "../../lib/constants/timing";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { getPlanConfig } from "../../lib/plan-config";
import { isLegacyPricingActive } from "../../lib/pricing-mode";
import { getPaidPlanPrices, isBillingEnabled } from "../../lib/stripe";
import type { AppEnv } from "../../middleware/auth";

function isReleasedToEveryone(flag: FeatureFlagKey): boolean {
  return isFeatureEnabled(flag, { orgId: null, isStaff: false });
}

function planDetails() {
  const plans = getPlanConfig();
  return {
    plans: isLegacyPricingActive()
      ? { ...plans, business: plans.legacyBusiness }
      : plans,
    maxConnectedSorters: MAX_CONNECTED_SORTERS,
    unreleasedPlanKeys: unreleasedPlanKeys(isReleasedToEveryone),
    unreleasedComparisonRows: unreleasedPlanComparisonRows(isReleasedToEveryone),
  };
}

export const pricingRoute = new Hono<AppEnv>().get("/pricing", async (c) => {
  const planPrices = isBillingEnabled() ? await getPaidPlanPrices() : null;
  c.header("Cache-Control", PUBLIC_PRICING_CACHE_CONTROL);
  return c.json({
    success: true,
    data: {
      business: planPrices?.business.month ?? null,
      businessYearly: planPrices?.business.year ?? null,
      planPrices,
      ...planDetails(),
    },
  });
});
