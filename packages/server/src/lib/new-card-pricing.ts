import { backgroundWorkDb } from "../db";
import { automaticAuditRecorder } from "./audit/audit-log";
import { loadSellPriceConfig } from "./card-pricing";
import {
  ORG_BILLING_PLAN_CACHE_TTL_MS,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
} from "./constants/org-settings-read-cache";
import {
  NEW_CARD_PRICING_DELAY_MS,
  NEW_CARD_PRICING_FEATURE_CACHE_VARIANT_KEY,
} from "./constants/reprice";
import { createOrgReadCache, invalidateOrgCardReadCaches } from "./org-read-cache";
import { orgHasFeature } from "./plan-config";
import { loadOrgPricing } from "./price-source";
import { runReprice } from "./reprice";

const scheduledOrgs = new Map<string, ReturnType<typeof setTimeout>>();
const runningOrgs = new Set<string>();
const orgsWithChangesWhileRunning = new Set<string>();

const newCardPricingFeatureCache = createOrgReadCache<boolean>(
  "org.newCardPricingFeature",
  ORG_BILLING_PLAN_CACHE_TTL_MS,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

function orgPricesNewCards(orgId: string): Promise<boolean> {
  return newCardPricingFeatureCache.get(orgId, NEW_CARD_PRICING_FEATURE_CACHE_VARIANT_KEY, () =>
    backgroundWorkDb.transaction((tx) => orgHasFeature(tx, orgId, "businessTools")),
  );
}

async function priceUnpricedCards(orgId: string): Promise<void> {
  scheduledOrgs.delete(orgId);
  runningOrgs.add(orgId);
  try {
    if (!(await orgPricesNewCards(orgId))) return;
    const config = await loadSellPriceConfig(backgroundWorkDb, orgId);
    const pricing = await loadOrgPricing(backgroundWorkDb, orgId);
    const summary = await runReprice(backgroundWorkDb, orgId, pricing, config, {}, {
      apply: true,
      onlyUnpriced: true,
      changeSource: "newCard",
      audit: automaticAuditRecorder(backgroundWorkDb, orgId),
    });
    if (summary.cardCount > 0) invalidateOrgCardReadCaches(orgId);
  } catch (err) {
    console.error("[new-card-pricing] Pricing new cards failed for org", orgId, err);
  } finally {
    runningOrgs.delete(orgId);
    if (orgsWithChangesWhileRunning.delete(orgId)) priceUnpricedCardsSoon(orgId);
  }
}

export function priceUnpricedCardsSoon(orgId: string): void {
  if (runningOrgs.has(orgId)) {
    orgsWithChangesWhileRunning.add(orgId);
    return;
  }
  if (scheduledOrgs.has(orgId)) return;
  scheduledOrgs.set(
    orgId,
    setTimeout(() => void priceUnpricedCards(orgId), NEW_CARD_PRICING_DELAY_MS),
  );
}
