import {
  allExportAdapters,
  exportEntryKey,
  groupExportCards,
  marketplaceByKey,
  marketplaceForExportFormat,
} from "@magic-vault/shared";
import type { Transaction } from "../db";
import { loadCardSellPrices, pricingCurrency } from "./card-pricing";
import { TCGPLAYER_EXPORT_FORMAT } from "./constants/tcgplayer-export";
import { isFeatureEnabled } from "./feature-flags";
import type { ExportListingPricesInput, ScanExportCard } from "./interfaces/export-listing-prices";
import { adjustedSellPrices, marketplaceAdjustPercent } from "./marketplace-pricing";
import { orgHasFeature } from "./plan-config";

export function exportFormatListsPrices(format: string): boolean {
  return allExportAdapters.some((adapter) => adapter.key === format && adapter.listingPriceCurrency !== undefined);
}

export function highestSellPriceByEntryKey(
  cards: ScanExportCard[],
  sellPrices: ReadonlyMap<string, number | null>,
): Map<string, number> {
  const entries = groupExportCards(cards, "card-foil", false);
  const highestByKey = new Map<string, number>();
  cards.forEach((card, index) => {
    const price = sellPrices.get(card.scanId);
    if (price == null) return;
    const key = exportEntryKey(entries[index]);
    highestByKey.set(key, Math.max(highestByKey.get(key) ?? price, price));
  });
  return highestByKey;
}

export async function loadExportListingPrices(
  tx: Transaction,
  input: ExportListingPricesInput,
): Promise<Record<string, number> | undefined> {
  const adapter = allExportAdapters.find((candidate) => candidate.key === input.format);
  if (!adapter?.listingPriceCurrency || input.cards.length === 0) return undefined;
  if (pricingCurrency(input.pricing) !== adapter.listingPriceCurrency) return undefined;
  const audience = { orgId: input.orgId, isStaff: input.isStaff };
  const exportsSellPrices =
    isFeatureEnabled("exportSellPrices", audience) ||
    (input.format === TCGPLAYER_EXPORT_FORMAT && isFeatureEnabled("marketplaceListings", audience));
  if (!exportsSellPrices) return undefined;
  if (!(await orgHasFeature(tx, input.orgId, "businessTools"))) return undefined;
  const sellPrices = await loadCardSellPrices(
    tx,
    input.orgId,
    input.cards.map((card) => card.scanId),
    input.pricing,
  );
  const chosenMarketplace = isFeatureEnabled("exportListingChoice", audience) ? input.listedOn : undefined;
  const marketplace = marketplaceByKey(chosenMarketplace) ?? marketplaceForExportFormat(input.format);
  const listingPrices = marketplace
    ? adjustedSellPrices(sellPrices, await marketplaceAdjustPercent(tx, input.orgId, marketplace.key))
    : sellPrices;
  return Object.fromEntries(highestSellPriceByEntryKey(input.cards, listingPrices));
}
