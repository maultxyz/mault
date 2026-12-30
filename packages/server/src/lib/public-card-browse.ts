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
  type CardFilters,
  type OrgPricing,
  type PublicCardDetail,
  type PublicCardPage,
  type PublicCardFacets,
  type PublicCardFilters,
  type PublicCardGame,
  type PublicCardSort,
  type ScanImageSide,
  DEFAULT_CONDITION_SCALE,
  toConditionScale,
  type ConditionScale,
} from "@magic-vault/shared";
import { conditionGradeSql } from "./condition-scale";
import { sql, type SQL } from "drizzle-orm";
import { publicReadQuery, type Transaction } from "../db";
import { cardFilterSql, loadCardStatsForSource } from "../routes/collections/cards-query";
import {
  loadStoredCardsByRowIds,
  toStoredCards,
} from "../routes/storage-locations/shared";
import { cardCatalogJoinSql } from "./card-catalog-sql";
import { cardPricesJoinSql, joinedScannedCardPriceSql } from "./card-price-sql";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import { CATALOG_CC_ALIAS_COLUMNS } from "./constants/saved-cards";
import {
  PUBLIC_CARD_FACET_DIMENSIONS,
  PUBLIC_CARD_FILTER_LIST_KEYS,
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
  PublicCardFilterDimension,
  PublicCardImageRow,
  NarrowedPublicCardFacetsRow,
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
import { cardColorCountsSql } from "./card-field-filter-sql";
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
  showsCardmarketConditions: boolean,
): PublicCardsRequest {
  return {
    search: (query.search ?? "")
      .toLowerCase()
      .trim()
      .slice(0, PUBLIC_CARDS_SEARCH_MAX_LENGTH),
    sort: parseSort(query.sort, showsPrices),
    gameKey: query.game || null,
    filters: parseFilters(query.filters, showsPrices),
    conditionScale: showsCardmarketConditions ? toConditionScale(query.conditionScale) : DEFAULT_CONDITION_SCALE,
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

function catalogFilterSql(filters: Partial<CardFilters>, search = ""): SQL {
  return cardFilterSql({
    search,
    sort: null,
    grouped: false,
    filters: { ...EMPTY_CARD_FILTERS, ...filters },
  });
}

function publicFilterSqlByDimension(
  filters: PublicCardFilters,
  pricing: OrgPricing,
  sellPrices: SellPriceSqlContext | null,
  conditionScale: ConditionScale,
): Record<PublicCardFilterDimension, SQL> {
  const prices: SQL[] = [];
  if (filters.minPrice !== null) {
    prices.push(sql`${cardPriceSql(pricing, sellPrices)} >= ${filters.minPrice}::float8`);
  }
  if (filters.maxPrice !== null) {
    prices.push(sql`${cardPriceSql(pricing, sellPrices)} <= ${filters.maxPrice}::float8`);
  }
  return {
    sets: catalogFilterSql({ sets: filters.sets }),
    rarities: catalogFilterSql({ rarities: filters.rarities }),
    colors: catalogFilterSql({ colors: filters.colors }),
    foilTypes: catalogFilterSql({ foilTypes: filters.foilTypes }),
    conditions:
      filters.conditions.length > 0
        ? sql`${conditionGradeSql("cc", conditionScale)} = ANY(${pgTextArray(filters.conditions)}::text[])`
        : sql`TRUE`,
    languages:
      filters.languages.length > 0
        ? sql`${PUBLIC_CARD_LANGUAGE} = ANY(${pgTextArray(filters.languages)}::text[])`
        : sql`TRUE`,
    finish:
      filters.finish === "foil"
        ? sql`cc.is_foil`
        : filters.finish === "nonfoil"
          ? sql`NOT cc.is_foil`
          : sql`TRUE`,
    price: prices.length > 0 ? sql.join(prices, sql` AND `) : sql`TRUE`,
  };
}

function publicFiltersSql(
  request: PublicCardsRequest,
  pricing: OrgPricing,
  sellPrices: SellPriceSqlContext | null,
): SQL {
  return sql.join(
    [
      catalogFilterSql({}, request.search),
      ...Object.values(publicFilterSqlByDimension(request.filters, pricing, sellPrices, request.conditionScale)),
    ],
    sql` AND `,
  );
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
    cardmarketCondition: stored.cardmarketCondition,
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
  const result = await publicReadQuery((tx) => tx.execute(sql`
    SELECT cc.captured_image_key, cc.captured_image_data_url,
      cc.captured_back_image_key, cc.captured_back_image_data_url
    FROM collection_cards cc
    ${PUBLIC_CARD_JOINS}
    WHERE cc.guid = ${scanId}::uuid AND ${publicCardsWhere(scope)}
    LIMIT 1
  `));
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
  conditionScale: ConditionScale,
): Promise<PublicCardFacets> {
  const where = publicCardsWhere(scope, gameKey);
  const stats = await loadCardStatsForSource(
    tx,
    { scope: STORED_CARD_CATALOG_SCOPE, joins: PUBLIC_CARD_JOINS, where },
    pricing,
  );
  const result = await tx.execute(sql`
    SELECT ${conditionGradeSql("cc", conditionScale)} AS condition, ${PUBLIC_CARD_LANGUAGE} AS language, cc.is_foil,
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

export function narrowsPublicCardFacets({ search, filters }: PublicCardsRequest): boolean {
  return (
    !!search ||
    filters.finish !== "all" ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    PUBLIC_CARD_FILTER_LIST_KEYS.some((key) => filters[key].length > 0)
  );
}

export function narrowedPublicCardFacetsSql(
  scope: PublicCardBrowseScope,
  request: PublicCardsRequest,
  pricing: OrgPricing,
  sellPrices: SellPriceSqlContext | null,
): SQL {
  const { filters } = request;
  const matches = publicFilterSqlByDimension(filters, pricing, sellPrices, request.conditionScale);
  const usesPrices = filters.minPrice !== null || filters.maxPrice !== null;
  const matchingEveryOther = (dimension: PublicCardFilterDimension) =>
    sql.join(
      PUBLIC_CARD_FACET_DIMENSIONS.filter((other) => other !== dimension).map(
        (other) => sql.raw(`matches_${other.toLowerCase()}`),
      ),
      sql` AND `,
    );
  const countsByKey = (dimension: PublicCardFilterDimension, column: string) => sql`(
    SELECT COALESCE(json_agg(json_build_object('key', key, 'count', count)), '[]'::json) FROM (
      SELECT ${sql.raw(column)} AS key, count(*)::int AS count
      FROM base
      WHERE ${matchingEveryOther(dimension)} AND COALESCE(${sql.raw(column)}, '') <> ''
      GROUP BY 1
    ) counted
  )`;
  return sql`
    WITH base AS MATERIALIZED (
      SELECT cc.card_set AS set_code,
        ${CATALOG_CC_ALIAS_COLUMNS.setName} AS set_name,
        ${CATALOG_CC_ALIAS_COLUMNS.rarity} AS rarity,
        ${CATALOG_CC_ALIAS_COLUMNS.colorIdentity} AS colors,
        COALESCE(cc.foil_type, CASE WHEN cc.is_foil THEN 'Foil' END) AS foil_type,
        ${conditionGradeSql("cc", request.conditionScale)} AS condition,
        ${PUBLIC_CARD_LANGUAGE} AS language,
        cc.is_foil,
        ${sql.join(
          PUBLIC_CARD_FACET_DIMENSIONS.map(
            (dimension) =>
              sql`COALESCE(${matches[dimension]}, FALSE) AS ${sql.raw(`matches_${dimension.toLowerCase()}`)}`,
          ),
          sql`, `,
        )}
      FROM collection_cards cc
      ${PUBLIC_CARD_JOINS}
      ${cardCatalogJoinSql(STORED_CARD_CATALOG_SCOPE, CC_ALIAS_SQL_COLUMNS)}
      ${usesPrices ? cardPricesJoinSql("cp", STORED_CARD_CATALOG_SCOPE, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE ${publicCardsWhere(scope, request.gameKey)}
        AND ${catalogFilterSql({}, request.search)}
        AND ${matches.price}
    ),
    base_for_colors AS (SELECT colors FROM base WHERE ${matchingEveryOther("colors")})
    SELECT
      (
        SELECT COALESCE(json_agg(json_build_object('code', code, 'name', name, 'count', count)), '[]'::json) FROM (
          SELECT set_code AS code, COALESCE(max(set_name), set_code) AS name, count(*)::int AS count
          FROM base WHERE ${matchingEveryOther("sets")} AND set_code IS NOT NULL
          GROUP BY set_code
        ) counted
      ) AS sets,
      ${countsByKey("rarities", "rarity")} AS rarities,
      (
        SELECT COALESCE(json_agg(counted), '[]'::json)
        FROM (${cardColorCountsSql(sql`base_for_colors`)}) counted
      ) AS colors,
      ${countsByKey("foilTypes", "foil_type")} AS foil_types,
      ${countsByKey("conditions", "condition")} AS conditions,
      ${countsByKey("languages", "language")} AS languages,
      (SELECT count(*) FROM base WHERE is_foil AND ${matchingEveryOther("finish")})::int AS foil_count,
      (SELECT count(*) FROM base WHERE NOT is_foil AND ${matchingEveryOther("finish")})::int AS non_foil_count
  `;
}

export async function loadNarrowedPublicCardFacets(
  tx: Transaction,
  scope: PublicCardBrowseScope,
  request: PublicCardsRequest,
  pricing: OrgPricing,
): Promise<PublicCardFacets> {
  const sellPrices = await sellPriceContext(tx, scope, pricing);
  const result = await tx.execute(narrowedPublicCardFacetsSql(scope, request, pricing, sellPrices));
  const row = result.rows[0] as unknown as NarrowedPublicCardFacetsRow;
  return {
    sets: row.sets,
    rarities: row.rarities,
    colors: row.colors,
    foilTypes: row.foil_types,
    conditions: row.conditions,
    languages: row.languages,
    foilCount: row.foil_count,
    nonFoilCount: row.non_foil_count,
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
      cardmarketCondition: stored.cardmarketCondition,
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
