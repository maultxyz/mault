import { MARKETPLACES } from "@magic-vault/shared";
import { db } from "../db";
import { loadSellPriceConfig } from "./card-pricing";
import { isFeatureEnabled } from "./feature-flags";
import { MARKETPLACE_PRICE_UPDATERS } from "./marketplace-price-updaters";
import { recordMarketplaceActivity } from "./marketplace-sync/org-marketplaces";
import { invalidateOrgReadCaches } from "./org-read-cache";
import { orgHasFeature } from "./plan-config";

export async function sendPricesAfterReprice(orgId: string): Promise<number> {
  const audience = { orgId, isStaff: true };
  if (
    !isFeatureEnabled("marketplacePricing", audience) ||
    !isFeatureEnabled("marketplaceListings", audience) ||
    !isFeatureEnabled("marketplacePriceUpdates", audience)
  ) {
    return 0;
  }
  const pricing = await db.transaction(async (tx) =>
    (await orgHasFeature(tx, orgId, "businessTools")) ? (await loadSellPriceConfig(tx, orgId)).marketplaces : null,
  );
  if (!pricing) return 0;
  let sentCopyCount = 0;
  for (const { key, releaseFlag } of MARKETPLACES) {
    const updatePrices = MARKETPLACE_PRICE_UPDATERS[key];
    if (!updatePrices || !pricing[key].sendsAfterReprice) continue;
    if (releaseFlag && !isFeatureEnabled(releaseFlag, audience)) continue;
    const outcome = await updatePrices(orgId);
    if (!outcome) continue;
    sentCopyCount += outcome.updatedCopyCount;
    await recordMarketplaceActivity(db, orgId, key, "priceUpdates", outcome.errorCode);
  }
  if (sentCopyCount > 0) invalidateOrgReadCaches(orgId);
  return sentCopyCount;
}

export function sendPricesAfterRepriceInBackground(orgId: string): void {
  void sendPricesAfterReprice(orgId).catch((error: unknown) =>
    console.error("[marketplace-prices] Sending prices after a reprice failed for org", orgId, error),
  );
}
