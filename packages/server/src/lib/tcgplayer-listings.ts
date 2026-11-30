import {
  cardPriceFor,
  exportEntryKey,
  groupExportCards,
  tcgplayerCondition,
  tcgplayerProductLine,
  type ExportContext,
  type GroupedEntry,
  type OrgPricing,
  type ScannedCard,
  type TcgplayerListing,
  type TcgplayerRecentlyListed,
  type TcgplayerSkuMatch,
  TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS,
} from "@magic-vault/shared";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { withCardAudit } from "./audit/card-changes";
import type { AuditRecorder } from "./interfaces/audit";
import { collectionCards, collections } from "../db/schema";
import { findCardsCollection, loadAllCards } from "../routes/collections/cards-query";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import { loadCardSellPrices } from "./card-pricing";
import { notHeldByCardReservationsSql } from "./card-reservation-sql";
import type {
  ListableCardState,
  MarkedTcgplayerListed,
  TcgplayerListingCopy,
  TcgplayerListingDraft,
  TcgplayerPricesSentResult,
} from "./interfaces/tcgplayer-listings";
import { inventoryCardSql } from "./inventory-sql";
import { TCGPLAYER_MARKETPLACE_KEY } from "./constants/api-keys";
import {
  isListedOnMarketplaceSql,
  marketplaceListedAtSql,
  withMarketplaceListedSql,
} from "./marketplace-listings";
import { notReservedByOpenPicksSql } from "./order-reservations";
import { uuidArraySql } from "./sql-arrays";
import { resolveTcgplayerSkus } from "./tcgplayer-skus";

async function loadListableCardStates(
  tx: Transaction,
  orgId: string,
  collectionId: number,
): Promise<Map<string, ListableCardState>> {
  const result = await tx.execute(sql`
    SELECT
      cc.guid::text AS guid,
      ${isListedOnMarketplaceSql(sql`cc.marketplace_listings`, TCGPLAYER_MARKETPLACE_KEY)} AS is_listed,
      cc.tcgplayer_sent_price AS sent_price
    FROM collection_cards cc
    WHERE cc.collection_id = ${collectionId}
      AND cc.org_id = ${orgId}
      AND (
        cc.ready_to_list_at IS NOT NULL
        OR ${isListedOnMarketplaceSql(sql`cc.marketplace_listings`, TCGPLAYER_MARKETPLACE_KEY)}
      )
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
      AND ${notReservedByOpenPicksSql(orgId, sql`cc.guid`)}
  `);
  return new Map(
    (result.rows as { guid: string; is_listed: boolean; sent_price: number | null }[]).map((row) => [
      row.guid,
      { isListed: row.is_listed, sentPrice: row.sent_price == null ? null : Number(row.sent_price) },
    ]),
  );
}

function priceInCents(price: number): number {
  return Math.round(price * 100);
}

export function addCopyToTcgplayerListing(listing: TcgplayerListingDraft, copy: TcgplayerListingCopy): void {
  listing.quantity += 1;
  listing.card_ids.push(copy.scanId);
  if (copy.isListed) {
    listing.listed_card_ids.push(copy.scanId);
    listing.listedSentPrices.add(copy.sentPrice);
    if (
      copy.price != null &&
      (copy.sentPrice == null || priceInCents(copy.sentPrice) !== priceInCents(copy.price))
    ) {
      listing.needs_price_update = true;
    }
  } else {
    listing.unlisted_quantity += 1;
    listing.unlisted_card_ids.push(copy.scanId);
  }
  if (copy.price != null) {
    listing.prices.add(copy.price);
    listing.price = listing.price == null ? copy.price : Math.max(listing.price, copy.price);
  }
}

export function finishTcgplayerListing({
  prices,
  listedSentPrices,
  ...listing
}: TcgplayerListingDraft): TcgplayerListing {
  const [onlySentPrice] = listedSentPrices;
  return {
    ...listing,
    has_mixed_prices: prices.size > 1,
    sent_price: listedSentPrices.size === 1 && onlySentPrice != null ? onlySentPrice : null,
  };
}

function emptyListing(
  card: ScannedCard,
  entry: GroupedEntry,
  skuMatch: TcgplayerSkuMatch | null,
  ctx: ExportContext,
): TcgplayerListingDraft {
  const product = skuMatch?.product ?? null;
  return {
    object: "tcgplayer_listing",
    sku_id: skuMatch?.skuId ?? null,
    product_id: skuMatch?.productId ?? null,
    product_line: tcgplayerProductLine(ctx),
    set_name: product?.setName ?? card.card.setName ?? "",
    product_name: product?.name ?? card.card.name,
    number: product ? (product.number ?? "") : (card.card.collectorNumber ?? ""),
    rarity: product?.rarity ?? card.card.rarity ?? "",
    condition: tcgplayerCondition(entry, ctx),
    quantity: 0,
    unlisted_quantity: 0,
    price: null,
    market_price:
      skuMatch?.marketPrice ??
      cardPriceFor(
        entry.card,
        { isFoil: entry.isFoil, foilType: entry.foilType, stamp: entry.stamp },
        "tcgplayer",
        entry.condition,
        ctx.pricing?.conditionMultipliers,
      ),
    has_mixed_prices: false,
    card_ids: [],
    unlisted_card_ids: [],
    listed_card_ids: [],
    sent_price: null,
    needs_price_update: false,
    prices: new Set<number>(),
    listedSentPrices: new Set<number | null>(),
  };
}

export async function loadTcgplayerListings(
  tx: Transaction,
  orgId: string,
  pricing: OrgPricing,
  collectionGuid: string | undefined,
): Promise<TcgplayerListing[]> {
  const collectionRows = await tx
    .select({ guid: collections.guid })
    .from(collections)
    .where(
      and(
        eq(collections.orgId, orgId),
        eq(collections.isDeleted, false),
        collectionGuid ? eq(collections.guid, collectionGuid) : undefined,
      ),
    );
  const listings = new Map<string, TcgplayerListingDraft>();
  for (const { guid } of collectionRows) {
    if (!guid) continue;
    const collection = await findCardsCollection(tx, guid, orgId);
    if (!collection?.gameKey || !ADAPTERS_BY_GAME_KEY[collection.gameKey]?.tcgplayer) continue;
    const listable = await loadListableCardStates(tx, orgId, collection.id);
    if (listable.size === 0) continue;
    const cards = (await loadAllCards(tx, collection)).filter((card) => listable.has(card.scanId));
    const sellPrices = await loadCardSellPrices(
      tx,
      orgId,
      cards.map((card) => card.scanId),
      pricing,
    );
    const entries = groupExportCards(cards, "card-foil", false);
    const skuMatches = await resolveTcgplayerSkus(collection.gameKey, entries);
    const ctx: ExportContext = {
      isMtg: collection.gameKey === "mtg",
      fieldDefinitions: collection.fieldDefinitions ?? [],
      gameKey: collection.gameKey,
      gameName: collection.gameName ?? undefined,
      pricing,
    };
    cards.forEach((card, index) => {
      const entry = entries[index];
      const skuMatch = skuMatches[index]?.skuId ? skuMatches[index] : null;
      const key = skuMatch ? `sku:${skuMatch.skuId}` : `unmatched:${collection.gameKey}:${exportEntryKey(entry)}`;
      const listing = listings.get(key) ?? emptyListing(card, entry, skuMatch, ctx);
      listings.set(key, listing);
      const state = listable.get(card.scanId);
      addCopyToTcgplayerListing(listing, {
        scanId: card.scanId,
        isListed: state?.isListed === true,
        price: sellPrices.get(card.scanId) ?? null,
        sentPrice: state?.sentPrice ?? null,
      });
    });
  }
  return [...listings.values()]
    .map(finishTcgplayerListing)
    .sort(
      (a, b) =>
        Number(a.sku_id == null) - Number(b.sku_id == null) ||
        a.product_name.localeCompare(b.product_name) ||
        a.condition.localeCompare(b.condition),
    );
}

export async function loadTcgplayerRecentlyListed(
  tx: Transaction,
  orgId: string,
  now: Date,
): Promise<TcgplayerRecentlyListed> {
  const since = new Date(now.getTime() - TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS * 60 * 60 * 1000);
  const listedAt = marketplaceListedAtSql(sql`cc.marketplace_listings`, TCGPLAYER_MARKETPLACE_KEY);
  const result = await tx.execute(sql`
    SELECT ${listedAt} AS listed_at, count(*)::int AS quantity
    FROM collection_cards cc
    WHERE cc.org_id = ${orgId}
      AND ${listedAt} > ${since.toISOString()}::timestamptz
    GROUP BY 1
    ORDER BY 1
  `);
  const batches = (result.rows as { listed_at: string | Date; quantity: number }[]).map((row) => ({
    listed_at: new Date(row.listed_at).toISOString(),
    quantity: row.quantity,
  }));
  return {
    object: "tcgplayer_recently_listed",
    since: since.toISOString(),
    quantity: batches.reduce((total, batch) => total + batch.quantity, 0),
    batches,
  };
}

export async function markTcgplayerListed(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  cardIds: string[],
  listedAt: Date,
): Promise<MarkedTcgplayerListed> {
  const listedCardsWhere = and(
    eq(collectionCards.orgId, orgId),
    sql`${collectionCards.guid} = ANY(${uuidArraySql(cardIds)})`,
  )!;
  const updated = await withCardAudit(tx, audit, { where: listedCardsWhere }, () =>
    tx
      .update(collectionCards)
      .set({
        marketplaceListings: withMarketplaceListedSql(
          sql`${collectionCards.marketplaceListings}`,
          TCGPLAYER_MARKETPLACE_KEY,
          listedAt,
        ),
      })
      .where(listedCardsWhere)
      .returning({ collectionId: collectionCards.collectionId }),
  );
  const collectionIds = [...new Set(updated.map((row) => row.collectionId))];
  const changedCollections =
    collectionIds.length === 0
      ? []
      : await tx
          .select({ guid: collections.guid })
          .from(collections)
          .where(and(eq(collections.orgId, orgId), inArray(collections.id, collectionIds)));
  return {
    updated: updated.length,
    collectionGuids: changedCollections.flatMap((collection) => (collection.guid ? [collection.guid] : [])),
  };
}

export async function recordTcgplayerPricesSent(
  tx: Transaction,
  orgId: string,
  groups: { card_ids: string[]; price: number }[],
  sentAt: Date,
): Promise<TcgplayerPricesSentResult> {
  const collectionIds = new Set<number>();
  let updatedCount = 0;
  for (const group of groups) {
    const updated = await tx
      .update(collectionCards)
      .set({ tcgplayerSentPrice: group.price, tcgplayerPriceSentAt: sentAt })
      .where(
        and(
          eq(collectionCards.orgId, orgId),
          sql`${collectionCards.guid} = ANY(${uuidArraySql(group.card_ids)})`,
        ),
      )
      .returning({ collectionId: collectionCards.collectionId });
    updatedCount += updated.length;
    for (const row of updated) collectionIds.add(row.collectionId);
  }
  const changedCollections =
    collectionIds.size === 0
      ? []
      : await tx
          .select({ guid: collections.guid })
          .from(collections)
          .where(and(eq(collections.orgId, orgId), inArray(collections.id, [...collectionIds])));
  return {
    updated: updatedCount,
    collectionGuids: changedCollections.flatMap((collection) => (collection.guid ? [collection.guid] : [])),
  };
}
