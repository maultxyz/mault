import {
  MARKETPLACE_PRICE_UPDATES_MAX_ROWS,
  marketplaceByKey,
  type MarketplaceKey,
  type MarketplacePriceChange,
  type MarketplacePriceUpdate,
  type MarketplacePriceUpdates,
  type ScannedCard,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { loadAllCards } from "../routes/collections/cards-query";
import { notHeldByCardReservationsSql } from "./card-reservation-sql";
import { loadCardSellPrices, pricingCurrency } from "./card-pricing";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import type { ListedCopyPrices, ListedCopyRow } from "./interfaces/marketplace-price-updates";
import { MARKETPLACE_LISTING_PRICES } from "./marketplace-price-updaters";
import { adjustedSellPrices, marketplaceAdjustPercent } from "./marketplace-pricing";
import { isListedOnMarketplaceSql, marketplaceSentPriceSql } from "./marketplace-listings";
import { notHeldForPickingSql } from "./order-reservations";
import { loadOrgPricing } from "./price-source";

function cents(price: number): number {
  return Math.round(price * 100);
}

function biggestChange(update: MarketplacePriceUpdate): number {
  return Math.max(...update.changes.map((change) => Math.abs(change.price - (change.sentPrice ?? 0))));
}

export async function loadListedCopyPrices(
  tx: Transaction,
  orgId: string,
  marketplaces: readonly MarketplaceKey[],
): Promise<ListedCopyPrices> {
  const pricing = await loadOrgPricing(tx, orgId);
  const currency = pricingCurrency(pricing);
  const checked = marketplaces.filter((marketplace) => marketplaceByKey(marketplace)?.listingCurrency === currency);
  if (checked.length === 0) {
    return { currency, pricing, checked, cards: [], rowsByGuid: new Map(), listingPrices: [] };
  }
  const listings = sql`cc.marketplace_listings`;
  const sentPrices = sql`cc.marketplace_sent_prices`;
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS guid, c.id AS collection_id, c.guid::text AS collection_guid,
      c.lang AS collection_lang, g.key AS game_key, g.name AS game_name,
      ${sql.join(
        checked.map(
          (marketplace, index) => sql`
            ${isListedOnMarketplaceSql(listings, marketplace)} AS ${sql.raw(`listed_${index}`)},
            ${marketplaceSentPriceSql(sentPrices, marketplace)} AS ${sql.raw(`sent_${index}`)}`,
        ),
        sql`, `,
      )}
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id AND c.org_id = ${orgId} AND c.is_deleted = false
    LEFT JOIN games g ON g.id = c.game_id
    WHERE cc.org_id = ${orgId}
      AND (${sql.join(
        checked.map((marketplace) => isListedOnMarketplaceSql(listings, marketplace)),
        sql` OR `,
      )})
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
      AND ${notHeldForPickingSql(orgId, sql`cc.guid`)}
  `);
  const rows = result.rows as ListedCopyRow[];
  const rowsByGuid = new Map(rows.map((row) => [row.guid, row]));
  const scanIdsByCollection = new Map<number, { row: ListedCopyRow; scanIds: string[] }>();
  for (const row of rows) {
    const entry = scanIdsByCollection.get(row.collection_id) ?? { row, scanIds: [] };
    entry.scanIds.push(row.guid);
    scanIdsByCollection.set(row.collection_id, entry);
  }
  const cards: ScannedCard[] = [];
  for (const [collectionId, { row, scanIds }] of scanIdsByCollection) {
    cards.push(
      ...(await loadAllCards(tx, { id: collectionId, gameKey: row.game_key, lang: row.collection_lang }, scanIds, {
        includesAlternativeMatches: false,
      })),
    );
  }
  const sellPrices = await loadCardSellPrices(
    tx,
    orgId,
    cards.map((card) => card.scanId),
    pricing,
  );
  const adjustPercents: number[] = [];
  for (const marketplace of checked) adjustPercents.push(await marketplaceAdjustPercent(tx, orgId, marketplace));
  const listingPrices = checked.map((marketplace, index) =>
    MARKETPLACE_LISTING_PRICES[marketplace](
      cards.filter((card) => rowsByGuid.get(card.scanId)?.[`listed_${index}`] === true),
      adjustedSellPrices(sellPrices, adjustPercents[index]!),
    ),
  );
  return { currency, pricing, checked, cards, rowsByGuid, listingPrices };
}

export function listedCopyPriceChange(
  { rowsByGuid, listingPrices }: Pick<ListedCopyPrices, "rowsByGuid" | "listingPrices">,
  scanId: string,
  marketplaceIndex: number,
): Omit<MarketplacePriceChange, "marketplace"> | null {
  const row = rowsByGuid.get(scanId);
  if (row?.[`listed_${marketplaceIndex}`] !== true) return null;
  const price = listingPrices[marketplaceIndex]?.get(scanId);
  if (price == null) return null;
  const rawSentPrice = row[`sent_${marketplaceIndex}`];
  const sentPrice = rawSentPrice == null ? null : Number(rawSentPrice);
  return sentPrice != null && cents(sentPrice) === cents(price) ? null : { sentPrice, price };
}

export async function loadMarketplacePriceUpdates(
  tx: Transaction,
  orgId: string,
  marketplaces: readonly MarketplaceKey[],
): Promise<MarketplacePriceUpdates> {
  const listedCopies = await loadListedCopyPrices(tx, orgId, marketplaces);
  const { currency, checked, cards, rowsByGuid } = listedCopies;
  const counts = checked.map((marketplace) => ({ marketplace, copyCount: 0 }));
  const groups = new Map<string, MarketplacePriceUpdate>();
  for (const card of cards) {
    const row = rowsByGuid.get(card.scanId)!;
    const changes: MarketplacePriceChange[] = [];
    checked.forEach((marketplace, index) => {
      const change = listedCopyPriceChange(listedCopies, card.scanId, index);
      if (!change) return;
      changes.push({ marketplace, ...change });
      counts[index]!.copyCount += 1;
    });
    if (changes.length === 0) continue;
    const key = [
      row.collection_guid,
      card.card.id,
      card.language ?? "",
      card.condition ?? "",
      card.isFoil ? (card.foilType ?? "foil") : "",
      ...changes.map((change) => `${change.marketplace}:${change.sentPrice == null ? "" : cents(change.sentPrice)}:${cents(change.price)}`),
    ].join("|");
    const group = groups.get(key) ?? {
      collectionGuid: row.collection_guid,
      scanIds: [],
      name: card.card.name,
      setName: card.card.setName,
      collectorNumber: card.card.collectorNumber,
      imageUrl: card.card.image?.small ?? null,
      condition: card.condition ?? null,
      isFoil: card.isFoil === true,
      foilType: card.isFoil ? (card.foilType ?? null) : null,
      changes,
    };
    group.scanIds.push(card.scanId);
    groups.set(key, group);
  }
  const updates = [...groups.values()].sort(
    (a, b) => biggestChange(b) - biggestChange(a) || a.name.localeCompare(b.name),
  );
  return {
    currency,
    counts: counts.filter((count) => count.copyCount > 0),
    updates: updates.slice(0, MARKETPLACE_PRICE_UPDATES_MAX_ROWS),
    totalUpdateCount: updates.length,
  };
}
