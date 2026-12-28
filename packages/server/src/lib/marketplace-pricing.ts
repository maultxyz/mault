import { marketplaceListingPrice, type MarketplaceKey, type OrgPricing } from "@magic-vault/shared";
import type { Transaction } from "../db";
import { loadCardSellPrices, loadSellPriceConfig } from "./card-pricing";
import { isFeatureEnabled } from "./feature-flags";

export async function marketplaceAdjustPercent(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
): Promise<number> {
  if (!isFeatureEnabled("marketplacePricing", { orgId, isStaff: true })) return 0;
  return (await loadSellPriceConfig(tx, orgId)).marketplaces[marketplace].adjustPercent;
}

export function adjustedSellPrices(
  sellPrices: Map<string, number | null>,
  adjustPercent: number,
): Map<string, number | null> {
  if (adjustPercent === 0) return sellPrices;
  return new Map(
    [...sellPrices].map(([scanId, price]) => [
      scanId,
      price == null ? null : marketplaceListingPrice(price, adjustPercent),
    ]),
  );
}

export async function loadMarketplaceSellPrices(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  scanIds: string[],
  pricing: OrgPricing,
): Promise<Map<string, number | null>> {
  const sellPrices = await loadCardSellPrices(tx, orgId, scanIds, pricing);
  return adjustedSellPrices(sellPrices, await marketplaceAdjustPercent(tx, orgId, marketplace));
}
