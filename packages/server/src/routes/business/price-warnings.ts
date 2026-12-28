import { priceWarningsReviewedSchema, type ReviewedPriceWarnings } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { BUSINESS_FORBIDDEN_RESULT, BUSINESS_UPGRADE_REQUIRED_RESULT } from "../../lib/constants/business";
import {
  PRICE_WARNINGS_DISABLED_MESSAGE,
  PRICE_WARNINGS_REVIEW_INVALID_MESSAGE,
} from "../../lib/constants/price-warnings";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  loadPriceWarningPage,
  loadPriceWarningSummary,
  markPriceWarningsReviewed,
} from "../../lib/price-warnings";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { businessQuery, notFound, readJson } from "./shared";

async function arePriceWarningsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("priceWarnings", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export const priceWarningsRoute = new Hono<AppEnv>()
  .get("/price-warnings/summary", requireAuth, requireOrg, async (c) => {
    const noWarnings = { success: true, data: { count: 0, latestWarnedAt: null } };
    if (!(await arePriceWarningsEnabled(c))) return c.json(noWarnings);
    return businessQuery(c, async (tx, access) =>
      access.isLocked || !access.canViewPriceReviews
        ? noWarnings
        : { success: true, data: await loadPriceWarningSummary(tx, c.get("orgId")) },
    );
  })
  .get("/price-warnings", requireAuth, requireOrg, async (c) => {
    if (!(await arePriceWarningsEnabled(c))) return c.json(notFound(PRICE_WARNINGS_DISABLED_MESSAGE));
    const page = Math.max(Number.parseInt(c.req.query("page") ?? "", 10) || 1, 1);
    const search = (c.req.query("search") ?? "").trim();
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canViewPriceReviews) return BUSINESS_FORBIDDEN_RESULT;
      return { success: true, data: await loadPriceWarningPage(tx, c.get("orgId"), page, search) };
    });
  })
  .post("/price-warnings/reviewed", requireAuth, requireOrg, async (c) => {
    if (!(await arePriceWarningsEnabled(c))) return c.json(notFound(PRICE_WARNINGS_DISABLED_MESSAGE));
    const parsed = priceWarningsReviewedSchema.safeParse(await readJson(c));
    if (!parsed.success) {
      return c.json({ success: false, message: PRICE_WARNINGS_REVIEW_INVALID_MESSAGE }, 400);
    }
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManagePricing) return BUSINESS_FORBIDDEN_RESULT;
      const data: ReviewedPriceWarnings = {
        reviewedCount: await markPriceWarningsReviewed(tx, c.get("orgId"), parsed.data),
      };
      return { success: true, data };
    });
  });
