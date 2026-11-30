import { db } from "../db";
import { automaticAuditRecorder } from "./audit/audit-log";
import { loadSellPriceConfig } from "./card-pricing";
import { NEW_CARD_PRICING_DELAY_MS } from "./constants/reprice";
import { invalidateOrgReadCaches } from "./org-read-cache";
import { orgHasFeature } from "./plan-config";
import { loadOrgPricing } from "./price-source";
import { runReprice } from "./reprice";

const scheduledOrgs = new Map<string, ReturnType<typeof setTimeout>>();
const runningOrgs = new Set<string>();
const orgsWithChangesWhileRunning = new Set<string>();

async function priceUnpricedCards(orgId: string): Promise<void> {
  scheduledOrgs.delete(orgId);
  runningOrgs.add(orgId);
  try {
    const context = await db.transaction(async (tx) =>
      (await orgHasFeature(tx, orgId, "businessTools"))
        ? { config: await loadSellPriceConfig(tx, orgId), pricing: await loadOrgPricing(tx, orgId) }
        : null,
    );
    if (!context) return;
    const summary = await runReprice(db, orgId, context.pricing, context.config, {}, {
      apply: true,
      onlyUnpriced: true,
      changeSource: "newCard",
      audit: automaticAuditRecorder(db, orgId),
    });
    if (summary.cardCount > 0) invalidateOrgReadCaches(orgId);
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
