import {
  EMPTY_CARD_FILTERS,
  LISTED_CARDS_PAGE_SIZE,
  cardMarketplaceListings,
  toCardCondition,
  type ListedCardsPage,
  type ListedCardsQuery,
  type ListedCardSort,
  type MarketplaceKey,
  type OrgPricing,
  type PlayingCard,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections, games, storageLocations } from "../db/schema";
import { cardFilterSql } from "../routes/collections/cards-query";
import { cardCatalogJoinSql } from "./card-catalog-sql";
import { cardWithoutSavedPricesSql, scannedCardPriceSql } from "./card-price-sql";
import { loadCardSellPrices, loadSellPriceConfig, pricingCurrency, sellPriceSql } from "./card-pricing";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import { LAST_LISTED_AT_SQL } from "./constants/listed-cards";
import { STORED_CARD_CATALOG_SCOPE, STORED_CARD_COLLECTION_JOINS } from "./constants/storage-locations";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import {
  hasMarketplaceListingsSql,
  isListedOnMarketplaceSql,
  marketplaceListedAtSql,
  toCardMarketplaceListings,
} from "./marketplace-listings";
import { loadOrgPricing } from "./price-source";
import { loadRankedIdPage } from "./ranked-id-page";
import { hydrateSavedCards } from "./saved-cards";

function listedCardOrderSql(
  sort: ListedCardSort,
  marketplace: MarketplaceKey | null,
  pricing: OrgPricing,
  sellConfig: SellPriceConfig,
): SQL {
  const listedAt = marketplace
    ? marketplaceListedAtSql(sql`cc.marketplace_listings`, marketplace)
    : LAST_LISTED_AT_SQL;
  const sellPrice = () =>
    sellPriceSql(scannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS), sellConfig, pricingCurrency(pricing));
  switch (sort) {
    case "newest":
      return sql`${listedAt} DESC, cc.id DESC`;
    case "oldest":
      return sql`${listedAt}, cc.id`;
    case "name":
      return sql`cc.card_name COLLATE "und-x-icu", cc.id`;
    case "priceHigh":
      return sql`${sellPrice()} DESC NULLS LAST, cc.id DESC`;
    case "priceLow":
      return sql`${sellPrice()} NULLS LAST, cc.id DESC`;
  }
}

export async function loadListedCardsPage(
  tx: Transaction,
  orgId: string,
  { search, marketplace, collectionGuid, sort, page: requestedPage }: ListedCardsQuery,
  releasedMarketplaceKeys: readonly MarketplaceKey[],
): Promise<ListedCardsPage> {
  const pricing = await loadOrgPricing(tx, orgId);
  const sellConfig = await loadSellPriceConfig(tx, orgId);
  const listings = sql`cc.marketplace_listings`;
  const { rowIds, total, page } = await loadRankedIdPage(
    tx,
    sql`ranked AS (
      SELECT cc.id, row_number() OVER (ORDER BY ${listedCardOrderSql(sort, marketplace, pricing, sellConfig)}) AS rn
      FROM collection_cards cc
      ${STORED_CARD_COLLECTION_JOINS}
      ${search ? cardCatalogJoinSql(STORED_CARD_CATALOG_SCOPE, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE cc.org_id = ${orgId}
        AND ${marketplace ? isListedOnMarketplaceSql(listings, marketplace) : hasMarketplaceListingsSql(listings)}
        ${collectionGuid ? sql`AND col.guid = ${collectionGuid}::uuid` : sql``}
        AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
        AND ${cardFilterSql({ search: search.toLowerCase(), sort: null, filters: EMPTY_CARD_FILTERS, grouped: false, unreviewed: false })}
    )`,
    LISTED_CARDS_PAGE_SIZE,
    requestedPage,
  );
  const currency = pricingCurrency(pricing);
  const pageSize = LISTED_CARDS_PAGE_SIZE;
  if (rowIds.length === 0) return { currency, cards: [], total, page, pageSize };
  const rows = await tx
    .select({
      rowId: collectionCards.id,
      scanId: collectionCards.guid,
      card: sql<PlayingCard>`${cardWithoutSavedPricesSql(sql`(${collectionCards.card} - 'raw')`)}`,
      isFoil: collectionCards.isFoil,
      foilType: collectionCards.foilType,
      stamp: collectionCards.stamp,
      condition: collectionCards.condition,
      language: collectionCards.language,
      marketplaceListings: collectionCards.marketplaceListings,
      marketplaceSentPrices: collectionCards.marketplaceSentPrices,
      collectionGuid: collections.guid,
      collectionName: collections.name,
      collectionLang: collections.lang,
      gameKey: games.key,
      locationGuid: storageLocations.guid,
      locationName: storageLocations.name,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(
      storageLocations,
      and(eq(storageLocations.id, collectionCards.locationId), eq(storageLocations.isDeleted, false)),
    )
    .where(and(eq(collectionCards.orgId, orgId), inArray(collectionCards.id, rowIds)));
  const positionByRowId = new Map(rowIds.map((rowId, index) => [rowId, index]));
  rows.sort((a, b) => positionByRowId.get(a.rowId)! - positionByRowId.get(b.rowId)!);
  const cards = await hydrateSavedCards(
    rows.map((row) => ({ gameKey: row.gameKey, lang: row.collectionLang, card: row.card })),
    { includeRaw: false },
  );
  const sellPrices = await loadCardSellPrices(
    tx,
    orgId,
    rows.map((row) => row.scanId!),
    pricing,
  );
  return {
    currency,
    cards: rows.map((row, index) => {
      const card = cards[index]!;
      return {
        scanId: row.scanId!,
        collectionGuid: row.collectionGuid!,
        collectionName: row.collectionName,
        name: card.name,
        setName: card.setName,
        collectorNumber: card.collectorNumber ?? "",
        imageUrl: card.image?.small ?? null,
        largeImageUrl: card.image?.normal ?? card.image?.small ?? null,
        isFoil: row.isFoil,
        foilType: row.isFoil ? row.foilType : null,
        stamp: row.stamp,
        condition: toCardCondition(row.condition),
        language: row.language,
        locationGuid: row.locationGuid,
        locationName: row.locationName,
        sellPrice: sellPrices.get(row.scanId!) ?? null,
        listings: cardMarketplaceListings(toCardMarketplaceListings(row.marketplaceListings)).flatMap(
          ({ marketplace: listedOn, listedAt }) =>
            releasedMarketplaceKeys.includes(listedOn.key)
              ? [
                  {
                    marketplace: listedOn.key,
                    listedAt,
                    sentPrice: row.marketplaceSentPrices?.[listedOn.key] ?? null,
                  },
                ]
              : [],
        ),
      };
    }),
    total,
    page,
    pageSize,
  };
}
