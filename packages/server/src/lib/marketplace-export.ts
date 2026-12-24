import {
  exportEntryKey,
  groupExportCards,
  isMarketplaceReleased,
  marketplaceByKey,
  marketplaceForExportFormat,
  type Marketplace,
  type MarketplaceKey,
} from "@magic-vault/shared";
import type { Context } from "hono";
import type { Transaction } from "../db";
import type { AppEnv } from "../middleware/auth";
import { auditedQuery } from "./audit/audited-query";
import { pricingCurrency } from "./card-pricing";
import { TCGPLAYER_EXPORT_FORMAT } from "./constants/tcgplayer-export";
import { isFeatureEnabled, resolvedFeatureFlags } from "./feature-flags";
import type { ExportListingPricesInput, ScanExportCard } from "./interfaces/export-listing-prices";
import type { MarketplaceExportListing } from "./interfaces/marketplace-export";
import { markCardsListedOnMarketplace, recordMarketplaceSentPrices } from "./marketplace-listings";
import { recordMarketplaceActivity } from "./marketplace-sync/org-marketplaces";
import { orgHasFeature } from "./plan-config";
import { emitCollectionCardsChanged } from "./session-stream";

export function exportedPricesByCard(
  cards: ScanExportCard[],
  pricesByEntryKey: Record<string, number> | undefined,
): MarketplaceExportListing["sentPrices"] {
  if (!pricesByEntryKey) return [];
  const entries = groupExportCards(cards, "card-foil", false);
  const cardIdsByPrice = new Map<number, string[]>();
  cards.forEach((card, index) => {
    const price = pricesByEntryKey[exportEntryKey(entries[index])];
    if (price == null) return;
    cardIdsByPrice.set(price, [...(cardIdsByPrice.get(price) ?? []), card.scanId]);
  });
  return [...cardIdsByPrice].map(([price, cardIds]) => ({ cardIds, price }));
}

export function marketplaceToMarkOnExport(
  format: string,
  listedOn: MarketplaceKey | null | undefined,
  isChoiceEnabled: boolean,
  currency: string,
): Marketplace | null {
  if (isChoiceEnabled && listedOn !== undefined) return marketplaceByKey(listedOn);
  const marketplace = marketplaceForExportFormat(format);
  return format === TCGPLAYER_EXPORT_FORMAT && marketplace?.listingCurrency === currency ? marketplace : null;
}

export async function loadMarketplaceExportListing(
  tx: Transaction,
  input: ExportListingPricesInput,
  pricesByEntryKey: Record<string, number> | undefined,
): Promise<MarketplaceExportListing | null> {
  if (input.cards.length === 0) return null;
  const audience = { orgId: input.orgId, isStaff: input.isStaff };
  if (!isFeatureEnabled("marketplaceListings", audience)) return null;
  const currency = pricingCurrency(input.pricing);
  const marketplace = marketplaceToMarkOnExport(
    input.format,
    input.listedOn,
    isFeatureEnabled("exportListingChoice", audience),
    currency,
  );
  if (!marketplace || !isMarketplaceReleased(marketplace, resolvedFeatureFlags(audience))) return null;
  if (!(await orgHasFeature(tx, input.orgId, "businessTools"))) return null;
  return {
    marketplace: marketplace.key,
    scanIds: input.cards.map((card) => card.scanId),
    sentPrices: marketplace.listingCurrency === currency ? exportedPricesByCard(input.cards, pricesByEntryKey) : [],
  };
}

export async function recordMarketplaceExportListing(
  c: Context<AppEnv>,
  { marketplace, scanIds, sentPrices }: MarketplaceExportListing,
): Promise<void> {
  const orgId = c.get("orgId");
  const marked = await auditedQuery(c, async (tx, audit) => {
    const result = await markCardsListedOnMarketplace(tx, audit, orgId, scanIds, marketplace, new Date());
    if (sentPrices.length > 0) await recordMarketplaceSentPrices(tx, orgId, marketplace, sentPrices);
    await recordMarketplaceActivity(tx, orgId, marketplace, "listing", null);
    return result;
  });
  for (const collectionGuid of marked.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
}
