import {
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_CARD_FILTERS,
  EMPTY_PUBLIC_CARD_FILTERS,
  PUBLIC_CARDS_PAGE_SIZE,
  PUBLIC_CARDS_PAGE_SIZE_MAX,
  PUBLIC_CARD_PRICE_SORTS,
  PUBLIC_CARDS_SEARCH_MAX_LENGTH,
  PUBLIC_CARD_SORTS,
  PRICE_SOURCE_FIELDS,
  publicCardFiltersSchema,
  type OrgPricing,
  type PublicCardDetail,
  type PublicCardPage,
  type PublicCardFacets,
  type PublicCardFilters,
  type PublicCardGame,
  type PublicCardSort,
  type ScanImageSide,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { cardFilterSql, loadCardStatsForSource } from "../routes/collections/cards-query";
import {
  loadStoredCardsByRowIds,
  toStoredCards,
} from "../routes/storage-locations/shared";
import { cardCatalogJoinSql } from "./card-catalog-sql";
import { cardPricesJoinSql, joinedScannedCardPriceSql } from "./card-price-sql";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import {
  PUBLIC_CARD_JOINS,
  PUBLIC_CARD_LANGUAGE,
  PUBLIC_CARD_LINK_QUERY_PARAMS,
  PUBLIC_VIEW_LINK_FACETS_CACHE_TTL_MS,
} from "./constants/public-cards";
import { SHARE_LINK_CACHE_MAX_ENTRIES } from "./constants/api-keys";
import { createTtlCache } from "./ttl-cache";
import {
  INVENTORY_CARD_FILTER,
  STORED_CARD_CATALOG_SCOPE,
} from "./constants/storage-locations";
import type {
  PublicCardBrowseScope,
  PublicCardFacetBreakdownRow,
  PublicCardImageRow,
  PublicCardsRequest,
} from "./interfaces/public-cards";
import { loadScanImageSide, resolveBackScanImageUrl, resolveScanImageUrl } from "./scan-images";
import { pricesForShareLink } from "./share-link-pricing";
import { loadCardSellPrices, loadSellPriceConfig, sellPriceSql } from "./card-pricing";
import type { SellPriceSqlContext } from "./interfaces/card-pricing";
import { notHeldForPickingSql } from "./order-reservations";
import { notHeldByCardReservationsSql } from "./card-reservation-sql";
import { businessCardSql } from "./inventory-sql";
import { loadRankedIdPage } from "./ranked-id-page";
import { summarizePublicCardFacetRows } from "./public-card-facets";
import { integerArraySql, pgTextArray, uuidArraySql } from "./sql-arrays";

function publicCardsSourceSql(scope: PublicCardBrowseScope): SQL {
  const inCollections = sql`cc.collection_id = ANY(${integerArraySql(scope.collectionIds)})`;
  const inLocations = sql`cc.location_id = ANY(${integerArraySql(scope.storageLocationIds)})`;
  if (scope.collectionIds.length > 0 && scope.storageLocationIds.length > 0) {
    return sql`(${inCollections} OR ${inLocations})`;
  }
  if (scope.collectionIds.length > 0) return inCollections;
  if (scope.storageLocationIds.length > 0) return inLocations;
  return sql`false`;
}

function publicCardsWhere(scope: PublicCardBrowseScope, gameKey: string | null = null): SQL {
  return sql`cc.org_id = ${scope.orgId}
    AND ${publicCardsSourceSql(scope)}
    ${scope.collectionCardIds ? sql`AND cc.id = ANY(${integerArraySql(scope.collectionCardIds)})` : sql``}
    ${scope.inventoryOnly ? sql`AND ${INVENTORY_CARD_FILTER}` : sql``}
    ${scope.hidesCardsReservedByOpenPicks ? sql`AND ${notHeldForPickingSql(scope.orgId, sql`cc.guid`)}` : sql``}
    ${scope.hidesCardsHeldByReservations ? sql`AND ${notHeldByCardReservationsSql(scope.orgId, sql`cc.id`)}` : sql``}
    ${scope.hidesPrivateCards ? sql`AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}` : sql``}
    ${scope.hidesMarketplaceListedCards ? sql`AND cc.marketplace_listings = '{}'::jsonb` : sql``}
    ${gameKey ? sql`AND g.key = ${gameKey}` : sql``}`;
}

function parseSort(value: string | undefined, showsPrices: boolean): PublicCardSort {
  const sort = (PUBLIC_CARD_SORTS as readonly string[]).includes(value ?? "")
    ? (value as PublicCardSort)
    : DEFAULT_PUBLIC_CARD_SORT;
  const isPriceSort = (PUBLIC_CARD_PRICE_SORTS as readonly string[]).includes(sort);
  return isPriceSort && !showsPrices ? DEFAULT_PUBLIC_CARD_SORT : sort;
}

function parseFilters(value: string | undefined, showsPrices: boolean): PublicCardFilters {
  if (!value) return EMPTY_PUBLIC_CARD_FILTERS;
  let parsed: PublicCardFilters;
  try {
    const result = publicCardFiltersSchema.safeParse(JSON.parse(value));
    if (!result.success) return EMPTY_PUBLIC_CARD_FILTERS;
    parsed = result.data;
  } catch {
    return EMPTY_PUBLIC_CARD_FILTERS;
  }
  return showsPrices ? parsed : { ...parsed, minPrice: null, maxPrice: null };
}

export function parsePublicCardsRequest(
  query: Record<string, string>,
  showsPrices: boolean,
): PublicCardsRequest {
  return {
    search: (query.search ?? "")
      .toLowerCase()
      .trim()
      .slice(0, PUBLIC_CARDS_SEARCH_MAX_LENGTH),
    sort: parseSort(query.sort, showsPrices),
    gameKey: query.game || null,
    filters: parseFilters(query.filters, showsPrices),
    pageSize: Math.min(
      Math.max(
        Number.parseInt(query.limit ?? "", 10) ||
          PUBLIC_CARDS_PAGE_SIZE,
        1,
      ),
      PUBLIC_CARDS_PAGE_SIZE_MAX,
    ),
    requestedPage: Math.max(Number.parseInt(query.page ?? "", 10) || 1, 1),
  };
}

function cardPriceSql(pricing: OrgPricing, sellPrices: SellPriceSqlContext | null): SQL {
  const marketPrice = joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp");
  return sellPrices ? sellPriceSql(marketPrice, sellPrices.config, sellPrices.currency) : marketPrice;
}

async function sellPriceContext(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  pricing: OrgPricing,
): Promise<SellPriceSqlContext | null> {
  if (!scope.usesSellPrices) return null;
  return {
    config: await loadSellPriceConfig(tx, scope.orgId),
    currency: PRICE_SOURCE_FIELDS[pricing.source].currency,
  };
}

async function loadScopeSellPrices(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  scanIds: string[],
): Promise<Map<string, number | null> | null> {
  if (!scope.usesSellPrices) return null;
  return loadCardSellPrices(tx, scope.orgId, scanIds);
}

function cardOrderSql(
  scope: PublicCardBrowseScope,
  sort: PublicCardSort,
  pricing: OrgPricing,
  sellPrices: SellPriceSqlContext | null,
): SQL {
  if (scope.ordersByCollectionCardIds && scope.collectionCardIds && sort === DEFAULT_PUBLIC_CARD_SORT) {
    return sql`array_position(${integerArraySql(scope.collectionCardIds)}, cc.id) ASC`;
  }
  if (sort === "name") return sql`cc.card_name COLLATE "und-x-icu" ASC, cc.id ASC`;
  if (sort === "price-desc" || sort === "price-asc") {
    const direction = sort === "price-desc" ? sql`DESC` : sql`ASC`;
    return sql`${cardPriceSql(pricing, sellPrices)} ${direction} NULLS LAST, cc.id ASC`;
  }
  return sql`cc.scanned_at DESC, cc.id DESC`;
}

function publicFiltersSql(
  request: PublicCardsRequest,
  pricing: OrgPricing,
  sellPrices: SellPriceSqlContext | null,
): SQL {
  const { filters } = request;
  const conditions: SQL[] = [
    cardFilterSql({
      search: request.search,
      sort: null,
      grouped: false,
      filters: {
        ...EMPTY_CARD_FILTERS,
        sets: filters.sets,
        rarities: filters.rarities,
        colors: filters.colors,
        foilTypes: filters.foilTypes,
      },
    }),
  ];
  if (filters.conditions.length > 0) {
    conditions.push(sql`cc.condition = ANY(${pgTextArray(filters.conditions)}::text[])`);
  }
  if (filters.languages.length > 0) {
    conditions.push(
      sql`${PUBLIC_CARD_LANGUAGE} = ANY(${pgTextArray(filters.languages)}::text[])`,
    );
  }
  if (filters.finish === "foil") conditions.push(sql`cc.is_foil`);
  if (filters.finish === "nonfoil") conditions.push(sql`NOT cc.is_foil`);
  if (filters.minPrice !== null) {
    conditions.push(sql`${cardPriceSql(pricing, sellPrices)} >= ${filters.minPrice}::float8`);
  }
  if (filters.maxPrice !== null) {
    conditions.push(sql`${cardPriceSql(pricing, sellPrices)} <= ${filters.maxPrice}::float8`);
  }
  return sql.join(conditions, sql` AND `);
}

export async function loadPublicCardIdsPage(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  request: PublicCardsRequest,
  pricing: OrgPricing,
) {
  const { filters } = request;
  const usesPrices =
    request.sort === "price-desc" ||
    request.sort === "price-asc" ||
    filters.minPrice !== null ||
    filters.maxPrice !== null;
  const sellPrices = await sellPriceContext(tx, scope, pricing);
  const usesCatalog =
    !!request.search || filters.rarities.length > 0 || filters.colors.length > 0;
  const ranked = sql`
    ranked AS (
      SELECT cc.id, row_number() OVER (ORDER BY ${cardOrderSql(scope, request.sort, pricing, sellPrices)}) AS rn
      FROM collection_cards cc
      ${PUBLIC_CARD_JOINS}
      ${usesCatalog ? cardCatalogJoinSql(STORED_CARD_CATALOG_SCOPE, CC_ALIAS_SQL_COLUMNS) : sql``}
      ${usesPrices ? cardPricesJoinSql("cp", STORED_CARD_CATALOG_SCOPE, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE ${publicCardsWhere(scope, request.gameKey)}
        AND ${publicFiltersSql(request, pricing, sellPrices)}
    )`;
  return loadRankedIdPage(tx, ranked, request.pageSize, request.requestedPage);
}

export async function findPublicCardRowIds(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  scanIds: string[],
): Promise<Map<string, number>> {
  if (scanIds.length === 0) return new Map();
  const result = await tx.execute(sql`
    SELECT cc.id, cc.guid::text AS scan_id
    FROM collection_cards cc
    ${PUBLIC_CARD_JOINS}
    WHERE cc.guid = ANY(${uuidArraySql(scanIds)}) AND ${publicCardsWhere(scope)}
  `);
  const rows = result.rows as { id: number | string; scan_id: string }[];
  return new Map(rows.map((row) => [row.scan_id, Number(row.id)]));
}

export async function loadPublicCardDetail(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  scanId: string,
): Promise<PublicCardDetail | null> {
  const result = await tx.execute(sql`
    SELECT cc.id,
      cc.captured_image_key, cc.captured_image_data_url,
      cc.captured_back_image_key, cc.captured_back_image_data_url
    FROM collection_cards cc
    ${PUBLIC_CARD_JOINS}
    WHERE cc.guid = ${scanId}::uuid AND ${publicCardsWhere(scope)}
    LIMIT 1
  `);
  const row = result.rows[0] as unknown as PublicCardImageRow | undefined;
  if (!row) return null;
  const storedRows = await loadStoredCardsByRowIds(tx, [Number(row.id)]);
  const [stored] = await toStoredCards(storedRows, false);
  if (!stored) return null;
  const sellPrices = await loadScopeSellPrices(tx, scope, [stored.scanId]);
  const detail: PublicCardDetail = {
    ...(sellPrices ? { sellPrice: sellPrices.get(stored.scanId) ?? null } : {}),
    scanId: stored.scanId,
    gameKey: storedRows[0].gameKey,
    card: stored.card,
    isFoil: stored.isFoil,
    foilType: stored.foilType,
    stamp: stored.stamp,
    condition: stored.condition,
    language: stored.language,
    scanImageUrl: !scope.showsScans
      ? null
      : ((await resolveScanImageUrl({
          capturedImageKey: row.captured_image_key,
          capturedImageDataUrl: row.captured_image_data_url,
        })) ?? null),
    backScanImageUrl: !scope.showsScans
      ? null
      : ((await resolveBackScanImageUrl({
          capturedBackImageKey: row.captured_back_image_key,
          capturedBackImageDataUrl: row.captured_back_image_data_url,
        })) ?? null),
  };
  return pricesForShareLink(detail, scope.showsPrices);
}

export async function loadPublicCardScanImage(
  scope: PublicCardBrowseScope,
  scanId: string,
  side: ScanImageSide,
): Promise<Buffer | null> {
  if (!scope.showsScans) return null;
  const result = await db.execute(sql`
    SELECT cc.captured_image_key, cc.captured_image_data_url,
      cc.captured_back_image_key, cc.captured_back_image_data_url
    FROM collection_cards cc
    ${PUBLIC_CARD_JOINS}
    WHERE cc.guid = ${scanId}::uuid AND ${publicCardsWhere(scope)}
    LIMIT 1
  `);
  const row = result.rows[0] as unknown as PublicCardImageRow | undefined;
  if (!row) return null;
  return loadScanImageSide(
    {
      capturedImageKey: row.captured_image_key,
      capturedImageDataUrl: row.captured_image_data_url,
      capturedBackImageKey: row.captured_back_image_key,
      capturedBackImageDataUrl: row.captured_back_image_data_url,
    },
    side,
  );
}

export async function loadPublicCardFacets(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  gameKey: string | null,
  pricing: OrgPricing,
): Promise<PublicCardFacets> {
  const where = publicCardsWhere(scope, gameKey);
  const stats = await loadCardStatsForSource(
    tx,
    { scope: STORED_CARD_CATALOG_SCOPE, joins: PUBLIC_CARD_JOINS, where },
    pricing,
  );
  const result = await tx.execute(sql`
    SELECT cc.condition, ${PUBLIC_CARD_LANGUAGE} AS language, cc.is_foil,
      count(*)::int AS count
    FROM collection_cards cc ${PUBLIC_CARD_JOINS}
    WHERE ${where}
    GROUP BY 1, 2, 3
  `);
  const breakdown = summarizePublicCardFacetRows(
    result.rows as unknown as PublicCardFacetBreakdownRow[],
  );
  return {
    sets: stats.sets
      .map(({ code, name, count }) => ({ code, name, count }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    rarities: stats.rarities,
    colors: stats.colors,
    foilTypes: stats.foilTypes,
    conditions: breakdown.conditions,
    languages: breakdown.languages,
    foilCount: breakdown.foilCount,
    nonFoilCount: breakdown.nonFoilCount,
  };
}

export async function loadPublicCardGames(
  tx: Transaction,
  scope: PublicCardBrowseScope,
): Promise<{ cardCount: number; games: PublicCardGame[] }> {
  const result = await tx.execute(sql`
    SELECT g.key, g.name, count(*)::int AS card_count
    FROM collection_cards cc
    ${PUBLIC_CARD_JOINS}
    WHERE ${publicCardsWhere(scope)}
    GROUP BY g.key, g.name
    ORDER BY g.name
  `);
  const rows = result.rows as unknown as {
    key: string | null;
    name: string | null;
    card_count: number;
  }[];
  return {
    cardCount: rows.reduce((sum, row) => sum + Number(row.card_count), 0),
    games: rows.flatMap((row) =>
      row.key && row.name
        ? [{ key: row.key, name: row.name, cardCount: Number(row.card_count) }]
        : [],
    ),
  };
}


export async function loadPublicCardPage(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  request: PublicCardsRequest,
  pricing: OrgPricing,
): Promise<PublicCardPage> {
  const { rowIds, total, page } = await loadPublicCardIdsPage(tx, scope, request, pricing);
  const storedRows = await loadStoredCardsByRowIds(tx, rowIds);
  const storedCards = await toStoredCards(storedRows, false);
  const sellPrices = await loadScopeSellPrices(
    tx,
    scope,
    storedCards.map((stored) => stored.scanId),
  );
  const cardPage: PublicCardPage = {
    cards: storedCards.map((stored, index) => ({
      ...(sellPrices ? { sellPrice: sellPrices.get(stored.scanId) ?? null } : {}),
      scanId: stored.scanId,
      gameKey: storedRows[index].gameKey,
      card: stored.card,
      isFoil: stored.isFoil,
      foilType: stored.foilType,
      stamp: stored.stamp,
      condition: stored.condition,
      language: stored.language,
    })),
    total,
    page,
    pageSize: request.pageSize,
  };
  return pricesForShareLink(cardPage, scope.showsPrices);
}

function publicCardReadsKeyFrom(
  cacheKey: string | null | undefined,
  read: string,
  query: Record<string, string>,
): string | null {
  if (!cacheKey) return null;
  const parameters = Object.entries(query)
    .filter(([name]) => !PUBLIC_CARD_LINK_QUERY_PARAMS.includes(name))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, value]) => `${name}=${value}`)
    .join("&");
  return `${cacheKey}|${read}|${parameters}`;
}

export function publicCardReadsKey(
  scope: PublicCardBrowseScope,
  read: string,
  query: Record<string, string>,
): string | null {
  return publicCardReadsKeyFrom(scope.readsCacheKey, read, query);
}

export function publicCardFacetsCacheKey(
  scope: PublicCardBrowseScope,
  query: Record<string, string>,
): string | null {
  return publicCardReadsKeyFrom(scope.facetsCacheKey, "facets", query);
}

export const publicCardFacetsCache = createTtlCache<unknown>({
  name: "publicCards.viewLinkFacets",
  ttlMs: PUBLIC_VIEW_LINK_FACETS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});
