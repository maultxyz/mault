import {
  toBusinessPermissions,
  toBuylistConfig,
  mergeSellPriceConfigUpdate,
  type BusinessSettings,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { afterTransactionCommit } from "../../db/after-commit";
import { orgSettings } from "../../db/schema";
import { logActivity } from "../../lib/activity-log";
import { loadBusinessSettings } from "../../lib/business-access";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { loadOrgPricing } from "../../lib/price-source";
import { applyPriceWarningSettingsInBackground } from "../../lib/price-warnings";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { revalidateWithEtag } from "../../middleware/etag";
import { businessQuery, readJson } from "./shared";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
} from "../../lib/constants/business";

export const businessSettingsRoute = new Hono<AppEnv>()
  .get("/settings", requireAuth, requireOrg, revalidateWithEtag, (c) =>
    businessQuery(c, async (tx, access, audit) => ({
      success: true,
      data: {
        settings: await loadBusinessSettings(tx, c.get("orgId")),
        access,
      },
    })),
  )
  .put("/settings", requireAuth, requireOrg, async (c) => {
    const body = await readJson<BusinessSettings>(c);
    const buylist = toBuylistConfig(body.buylist);
    const permissions = toBusinessPermissions(body.permissions);
    const audience = { orgId: c.get("orgId"), isStaff: await isPlatformStaff(c.get("userId")) };
    const arePriceWarningsEnabled = isFeatureEnabled("priceWarnings", audience);
    const arePriceApprovalsEnabled = isFeatureEnabled("priceChangeApprovals", audience);
    const isMarketplacePricingEnabled = isFeatureEnabled("marketplacePricing", audience);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const storedSell = (await loadBusinessSettings(tx, orgId)).sell;
      const mergedSell =
        body.sell === undefined
          ? storedSell
          : mergeSellPriceConfigUpdate(storedSell, body.sell, new Date());
      const sell = {
        ...mergedSell,
        priceWarnings: !arePriceWarningsEnabled
          ? storedSell.priceWarnings
          : arePriceApprovalsEnabled
            ? mergedSell.priceWarnings
            : { ...mergedSell.priceWarnings, holdsLargeChanges: storedSell.priceWarnings.holdsLargeChanges },
        marketplaces: isMarketplacePricingEnabled ? mergedSell.marketplaces : storedSell.marketplaces,
      };
      const values = {
        buylistConfig: buylist,
        sellConfig: sell,
        businessPermissions: permissions,
        updatedAt: new Date(),
      };
      await tx
        .insert(orgSettings)
        .values({ orgId, ...values })
        .onConflictDoUpdate({ target: [orgSettings.orgId], set: values });
      await logActivity(audit, {
        action: "business.settings",
      });
      if (JSON.stringify(sell.priceWarnings) !== JSON.stringify(storedSell.priceWarnings)) {
        const check = { orgId, settings: sell.priceWarnings, pricing: await loadOrgPricing(tx, orgId) };
        afterTransactionCommit(tx, () => applyPriceWarningSettingsInBackground(check));
      }
      return { success: true, data: { buylist, sell, permissions } };
    });
  });
