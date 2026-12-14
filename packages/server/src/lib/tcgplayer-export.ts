import { exportEntryKey, groupExportCards, type OrgPricing } from "@magic-vault/shared";
import type { Context } from "hono";
import type { Transaction } from "../db";
import type { AppEnv } from "../middleware/auth";
import { auditedQuery } from "./audit/audited-query";
import { loadCardSellPrices, pricingCurrency } from "./card-pricing";
import {
  TCGPLAYER_EXPORT_FORMAT,
  TCGPLAYER_EXPORT_LISTING_CURRENCY,
} from "./constants/tcgplayer-export";
import { isFeatureEnabled } from "./feature-flags";
import type { TcgplayerExportCard, TcgplayerExportListing } from "./interfaces/tcgplayer-export";
import { orgHasFeature } from "./plan-config";
import { emitCollectionCardsChanged } from "./session-stream";
import { markTcgplayerListed, recordTcgplayerPricesSent } from "./tcgplayer-listings";

function highestPriceByEntryKey(
  cards: TcgplayerExportCard[],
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

export async function loadTcgplayerExportListing(
  tx: Transaction,
  input: {
    orgId: string;
    isStaff: boolean;
    format: string;
    cards: TcgplayerExportCard[];
    pricing: OrgPricing;
  },
): Promise<TcgplayerExportListing | null> {
  if (input.format !== TCGPLAYER_EXPORT_FORMAT || input.cards.length === 0) return null;
  if (pricingCurrency(input.pricing) !== TCGPLAYER_EXPORT_LISTING_CURRENCY) return null;
  if (!isFeatureEnabled("marketplaceListings", { orgId: input.orgId, isStaff: input.isStaff })) return null;
  if (!(await orgHasFeature(tx, input.orgId, "businessTools"))) return null;
  const sellPrices = await loadCardSellPrices(
    tx,
    input.orgId,
    input.cards.map((card) => card.scanId),
    input.pricing,
  );
  const pricesByEntryKey = highestPriceByEntryKey(input.cards, sellPrices);
  const entries = groupExportCards(input.cards, "card-foil", false);
  const scanIdsByPrice = new Map<number, string[]>();
  input.cards.forEach((card, index) => {
    const price = pricesByEntryKey.get(exportEntryKey(entries[index]));
    if (price == null) return;
    scanIdsByPrice.set(price, [...(scanIdsByPrice.get(price) ?? []), card.scanId]);
  });
  return {
    scanIds: input.cards.map((card) => card.scanId),
    pricesByEntryKey: Object.fromEntries(pricesByEntryKey),
    sentPrices: [...scanIdsByPrice].map(([price, cardIds]) => ({ card_ids: cardIds, price })),
  };
}

export async function recordTcgplayerExportListing(
  c: Context<AppEnv>,
  listing: TcgplayerExportListing,
): Promise<void> {
  const orgId = c.get("orgId");
  const marked = await auditedQuery(c, async (tx, audit) => {
    const result = await markTcgplayerListed(tx, audit, orgId, listing.scanIds, new Date());
    if (listing.sentPrices.length > 0) await recordTcgplayerPricesSent(tx, orgId, listing.sentPrices);
    return result;
  });
  for (const collectionGuid of marked.collectionGuids) emitCollectionCardsChanged(orgId, collectionGuid);
}
