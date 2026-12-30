import {
  BULK_SCAN_IDS_MAX,
  binConditionSchema,
  CARD_COLOR_MATCHES,
  CARD_FIELD_CONDITIONS_MAX,
  cardFiltersForRequest,
  DEFAULT_CARD_COLOR_MATCH,
  splitCardSortKeys,
  CARD_DUPLICATES_SORT_FIELD,
  CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
  CARD_PRICE_CHANGE_SORT_FIELD,
  cardPriceSortCurrencyOf,
  cardPriceSortSource,
  DEFAULT_CARD_SORT,
  EMPTY_CARD_FILTERS,
  PUBLIC_CARD_FILTER_VALUE_MAX_LENGTH,
  PUBLIC_CARD_FILTER_VALUES_MAX,
  PUBLIC_CARD_FINISHES,
  type BinWindow,
  type CardFilters,
  type CardStatsAggregate,
  type CollectionCardsQuery,
  setCardKey,
  type CollectionCopyCountsResponse,
  type FieldMeta,
  type GroupedScannedCard,
  type OrgPricing,
  type ScannedCard,
  type ScanTimelineBucket,
  type ScanTimelineGrouping,
  SORTABLE_FIELD_TYPES,
  toConditionMultipliers,
  toOrgPriceSource,
  EXPORT_STATUS_FILTERS,
  LISTING_READINESS_FILTERS,
  MARKETPLACE_KEYS,
  MARKETPLACE_LISTING_STATES,
  DEFAULT_CONDITION_SCALE,
  type ConditionScale,
} from "@magic-vault/shared";
import { storedScanPricesFromRows } from "../../lib/card-search/card-prices";
import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Transaction } from "../../db";
import { collections, games, orgSettings } from "../../db/schema";
import { toScannedCard } from "./shared";
import { cardmarketConditionSql, conditionGradeSql } from "../../lib/condition-scale";
import { matchesEnglishCardNameSql } from "../../lib/english-card-name-search";
import type {
  CachedGroupedCardRanking,
  BinCountRow,
  CardsCollection,
  CardSortScope,
  CardsPageEntryRow,
  CardsPageRow,
  CardsPageRows,
  CardsPageTotals,
  CardStatsSource,
  CollectionCardsPageEntries,
  CollectionCardRow,
  DuplicatesOrderColumns,
  GroupedCardMemberRow,
  GroupedCardRankingPage,
  GroupedCardRankingRow,
  GroupedCardRepresentativeRow,
  LoadAllCardsOptions,
  ParsedCardSort,
  UnhydratedCardsPageOptions,
} from "../../lib/interfaces/collections";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { GROUPED_CARD_RANKING_CACHE_MAX_ROWS } from "../../lib/constants/collection-read-caches";
import {
  buildGroupedCardRanking,
  groupedCardPageRows,
} from "../../lib/grouped-card-ranking";
import { integerArraySql, pgTextArray, uuidArraySql } from "../../lib/sql-arrays";
import {
  CARD_FILTER_LANGUAGE_SQL,
  CARD_STATS_CATALOG_CTE,
  CARD_STATS_KEYS_CTE,
  CARD_STATS_PRICES_CTE,
  NUMERIC_PREFIX_SQL_PATTERN,
} from "../../lib/constants/collections";
import {
  CARD_PRICE_COLUMNS,
  CARD_PRICE_DETAIL_KEYS,
  CC_ALIAS_SQL_COLUMNS,
} from "../../lib/constants/card-prices";
import {
  cardPricesJoinSql,
  cardWithoutSavedPricesSql,
  cardWithStoredPricesSql,
  joinedCardPricesJsonSql,
  joinedScannedCardPriceChangeAmountSql,
  joinedScannedCardPriceChangeRatioSql,
  joinedScannedCardPriceSql,
  scannedCardPriceSql,
} from "../../lib/card-price-sql";
import { cardCatalogJoinSql } from "../../lib/card-catalog-sql";
import { isListedOnMarketplaceSql } from "../../lib/marketplace-listings";
import { cardColorCountsSql, cardColorFilterSql, cardFieldConditionsSql } from "../../lib/card-field-filter-sql";
import {
  CARD_CATALOG_ALIAS,
  CATALOG_CC_ALIAS_COLUMNS,
} from "../../lib/constants/saved-cards";
import { hydrateSavedScans } from "../../lib/saved-cards";
import type {
  CardPriceDetailKey,
  CardPriceKey,
} from "../../lib/interfaces/card-prices";

const cardFilterValuesSchema = z
  .array(z.string().max(PUBLIC_CARD_FILTER_VALUE_MAX_LENGTH))
  .max(PUBLIC_CARD_FILTER_VALUES_MAX)
  .default([]);

const cardFilterPriceBoundSchema = z.number().finite().min(0).nullable().default(null);

const cardFiltersSchema = z
  .object({
    colors: z.array(z.string()).default([]),
    colorMatch: z.enum(CARD_COLOR_MATCHES).optional(),
    fieldConditions: z.array(binConditionSchema).max(CARD_FIELD_CONDITIONS_MAX).optional(),
    rarities: z.array(z.string()).default([]),
    bins: z.array(z.number().int().nullable()).default([]),
    needsAttention: z.boolean().default(false),
    hideDownloaded: z.boolean().default(false),
    sets: z.array(z.string()).default([]),
    minMatchPercent: z.number().min(0).max(100).default(0),
    foilTypes: z.array(z.string()).default([]),
    conditions: cardFilterValuesSchema,
    languages: cardFilterValuesSchema,
    finish: z.enum(PUBLIC_CARD_FINISHES).default("all"),
    minPrice: cardFilterPriceBoundSchema,
    maxPrice: cardFilterPriceBoundSchema,
    intakeLotGuid: z.string().uuid().nullable().default(null),
    listingReadiness: z.enum(LISTING_READINESS_FILTERS).nullable().default(null),
    exportStatus: z.enum(EXPORT_STATUS_FILTERS).nullable().default(null),
    marketplaceListing: z
      .object({ marketplace: z.enum(MARKETPLACE_KEYS), state: z.enum(MARKETPLACE_LISTING_STATES) })
      .nullable()
      .default(null),
  })
  .transform(({ hideDownloaded, ...filters }) => ({
    ...filters,
    exportStatus: filters.exportStatus ?? (hideDownloaded ? ("notExported" as const) : null),
  }));

const binWindowsSchema = z.array(
  z.object({
    binNumber: z.number().int(),
    lastEmptiedAt: z.number().nullable().optional(),
  }),
);

function parseJsonParam<T>(
  value: string | undefined,
  schema: z.ZodType<T>,
): T | null {
  if (!value) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function parseCardsQuery(
  params: Record<string, string | undefined>,
): CollectionCardsQuery {
  const parsedFilters = parseJsonParam(params.filters, cardFiltersSchema);
  const filters: CardFilters = parsedFilters ? cardFiltersForRequest(parsedFilters) : EMPTY_CARD_FILTERS;
  return {
    search: (params.search ?? "").toLowerCase().trim(),
    sort: params.sort || null,
    filters,
    grouped: params.grouped === "1",
    unreviewed: params.unreviewed === "1",
    ...(params.conditionScale === "cardmarket" && { conditionScale: "cardmarket" as const }),
  };
}

export function isUnfilteredCardsQuery({
  search,
  filters,
  unreviewed,
}: CollectionCardsQuery): boolean {
  return (
    !search &&
    !unreviewed &&
    Object.entries(filters).every(([key, value]) =>
      key === "finish"
        ? value === EMPTY_CARD_FILTERS.finish
        : Array.isArray(value)
          ? value.length === 0
          : !value,
    )
  );
}

export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "0", 10);
  return Number.isFinite(page) && page > 0 ? page : 0;
}

export function parseBinWindows(value: string | undefined): BinWindow[] {
  return parseJsonParam(value, binWindowsSchema) ?? [];
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function findCardsCollection(
  tx: Transaction,
  guid: string,
  orgId: string,
): Promise<CardsCollection | null> {
  if (!isUuid(guid)) return Promise.resolve(null);
  return readOrgSettingsResource(orgId, `collections:cards-collection:${guid}`, () =>
    loadCardsCollection(tx, guid, orgId),
  );
}

async function loadCardsCollection(
  tx: Transaction,
  guid: string,
  orgId: string,
): Promise<CardsCollection | null> {
  const [collection] = await tx
    .select({
      id: collections.id,
      name: collections.name,
      gameKey: games.key,
      gameName: games.name,
      lang: collections.lang,
      fieldDefinitions: games.fieldDefinitions,
      priceSource: orgSettings.priceSource,
      conditionMultipliers: orgSettings.conditionMultipliers,
    })
    .from(collections)
    .leftJoin(games, eq(games.id, collections.gameId))
    .leftJoin(orgSettings, eq(orgSettings.orgId, collections.orgId))
    .where(
      and(
        eq(collections.guid, guid),
        eq(collections.orgId, orgId),
        eq(collections.isDeleted, false),
      ),
    )
    .limit(1);
  if (!collection) return null;
  return {
    id: collection.id,
    name: collection.name,
    gameKey: collection.gameKey,
    gameName: collection.gameName,
    lang: collection.lang,
    fieldDefinitions: (collection.fieldDefinitions as FieldMeta[] | null) ?? [],
    pricing: {
      source: toOrgPriceSource(collection.priceSource),
      conditionMultipliers: toConditionMultipliers(collection.conditionMultipliers),
    },
  };
}

export function parseScanIds(body: { scanIds?: unknown }): string[] | null {
  const { scanIds } = body;
  if (
    !Array.isArray(scanIds) ||
    scanIds.length > BULK_SCAN_IDS_MAX ||
    !scanIds.every((id) => typeof id === "string")
  ) {
    return null;
  }
  return scanIds;
}

function jsonNumber(key: string): SQL {
  return sql`(CASE WHEN jsonb_typeof(cc.card -> ${key}::text) = 'number' THEN (cc.card ->> ${key}::text)::float8 END)`;
}

const COLOR_IDENTITY = CATALOG_CC_ALIAS_COLUMNS.colorIdentity;

const FOIL_LABEL = sql`COALESCE(cc.foil_type, CASE WHEN cc.is_foil THEN 'Foil' END)`;

function duplicateKeySql(conditionScale: ConditionScale | undefined): SQL {
  return sql`(cc.card_id || ':' || cc.is_foil::text || ':' || COALESCE(cc.foil_type, '') || ':' || COALESCE(cc.stamp, '') || ':' || ${conditionGradeSql("cc", conditionScale ?? DEFAULT_CONDITION_SCALE)} || ':' || COALESCE(cc.language, cc.card_lang, 'en'))`;
}

function isCardPriceKey(path: string): path is CardPriceKey {
  return path in CARD_PRICE_COLUMNS;
}

function isCardPriceDetailKey(key: string): key is CardPriceDetailKey {
  return (CARD_PRICE_DETAIL_KEYS as readonly string[]).includes(key);
}

const STORAGE_LOCATION_JOIN = sql`LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND NOT sl.is_deleted`;

const SCANNED_AT_MS = sql`(extract(epoch from cc.scanned_at) * 1000)::float8`;

function fieldValueSql(path: string): SQL {
  const segments = path.split(".");
  const saved = sql`COALESCE(${CATALOG_CC_ALIAS_COLUMNS.data} #> ${pgTextArray(segments)}::text[], cc.card #> ${pgTextArray(["raw", ...segments])}::text[], cc.card #> ${pgTextArray(segments)}::text[])`;
  if (isCardPriceKey(path)) {
    return sql`to_jsonb(${sql.raw(`cp.${CARD_PRICE_COLUMNS[path]}`)})`;
  }
  if (isCardPriceDetailKey(segments[0])) {
    return sql`(cp.details #> ${pgTextArray(segments)}::text[])`;
  }
  return saved;
}

function anyOf(values: string[]): SQL {
  return sql`ANY(${pgTextArray(values)}::text[])`;
}

export function cardQueryFiltersByPrice({ filters }: CollectionCardsQuery): boolean {
  return filters.minPrice !== null || filters.maxPrice !== null;
}

export function collectionCardFilterSql(
  query: CollectionCardsQuery,
  collection: Pick<CardsCollection, "gameKey" | "pricing" | "fieldDefinitions">,
  keepScanId?: string,
): SQL {
  return cardFilterSql(query, keepScanId, collection.pricing, collection.gameKey, collection.fieldDefinitions);
}

export function cardFilterSql(
  { filters, search, unreviewed, conditionScale }: CollectionCardsQuery,
  keepScanId?: string,
  pricing: OrgPricing | null = null,
  searchGameKey?: string | null,
  fieldDefinitions: FieldMeta[] = [],
): SQL {
  const conditions: SQL[] = [];

  if (unreviewed) {
    conditions.push(
      keepScanId
        ? sql`(NOT cc.is_reviewed OR cc.guid = ${keepScanId}::uuid)`
        : sql`NOT cc.is_reviewed`,
    );
  }

  if (filters.colors.length > 0) {
    conditions.push(
      cardColorFilterSql(filters.colors, filters.colorMatch ?? DEFAULT_CARD_COLOR_MATCH, COLOR_IDENTITY),
    );
  }

  const fieldConditions = cardFieldConditionsSql(filters.fieldConditions, fieldDefinitions);
  if (fieldConditions) conditions.push(fieldConditions);

  if (filters.rarities.length > 0) {
    conditions.push(sql`${CATALOG_CC_ALIAS_COLUMNS.rarity} = ${anyOf(filters.rarities)}`);
  }

  if (filters.bins.length > 0) {
    const numbered = filters.bins.filter((b): b is number => b !== null);
    const parts: SQL[] = [];
    if (filters.bins.includes(null)) parts.push(sql`cc.bin_number IS NULL`);
    if (numbered.length > 0) {
      parts.push(sql`cc.bin_number = ANY(${`{${numbered.join(",")}}`}::int[])`);
    }
    conditions.push(sql`(${sql.join(parts, sql` OR `)})`);
  }

  if (filters.needsAttention) {
    const needsAttention = sql`(cc.has_alternative_matches OR cc.low_confidence_match) AND NOT cc.is_corrected`;
    conditions.push(
      keepScanId
        ? sql`((${needsAttention}) OR cc.guid = ${keepScanId}::uuid)`
        : needsAttention,
    );
  }

  if (filters.exportStatus) {
    conditions.push(filters.exportStatus === "exported" ? sql`cc.is_downloaded` : sql`NOT cc.is_downloaded`);
  }

  if (filters.sets.length > 0) {
    conditions.push(sql`cc.card_set = ${anyOf(filters.sets)}`);
  }

  if (filters.foilTypes.length > 0) {
    conditions.push(sql`${FOIL_LABEL} = ${anyOf(filters.foilTypes)}`);
  }

  if (filters.conditions.length > 0) {
    conditions.push(sql`${conditionGradeSql("cc", conditionScale ?? DEFAULT_CONDITION_SCALE)} = ${anyOf(filters.conditions)}`);
  }

  if (filters.languages.length > 0) {
    conditions.push(sql`${CARD_FILTER_LANGUAGE_SQL} = ${anyOf(filters.languages)}`);
  }

  if (filters.finish === "foil") conditions.push(sql`cc.is_foil`);
  if (filters.finish === "nonfoil") conditions.push(sql`NOT cc.is_foil`);

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    if (!pricing) throw new Error("Filtering cards by price needs the org's pricing.");
    const price = scannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS);
    if (filters.minPrice !== null) {
      conditions.push(sql`${price} >= ${filters.minPrice}::float8`);
    }
    if (filters.maxPrice !== null) {
      conditions.push(sql`${price} <= ${filters.maxPrice}::float8`);
    }
  }

  if (filters.intakeLotGuid) {
    conditions.push(
      sql`cc.intake_lot_id = (SELECT il.id FROM intake_lots il WHERE il.guid = ${filters.intakeLotGuid}::uuid)`,
    );
  }

  if (filters.listingReadiness) {
    conditions.push(sql`cc.marketplace_listings = '{}'::jsonb`);
    conditions.push(
      filters.listingReadiness === "ready" ? sql`cc.ready_to_list_at IS NOT NULL` : sql`cc.ready_to_list_at IS NULL`,
    );
  }

  if (filters.marketplaceListing) {
    const isListed = isListedOnMarketplaceSql(sql`cc.marketplace_listings`, filters.marketplaceListing.marketplace);
    conditions.push(filters.marketplaceListing.state === "listed" ? isListed : sql`NOT ${isListed}`);
  }

  if (filters.minMatchPercent > 0) {
    conditions.push(
      sql`LEAST(100, GREATEST(0, COALESCE(${jsonNumber("confidence")}, 1 - ${jsonNumber("distance")}) * 100)) >= ${filters.minMatchPercent}::float8`,
    );
  }

  if (search) {
    const searchTextMatch = sql`strpos(${CATALOG_CC_ALIAS_COLUMNS.searchText}, ${search}::text) > 0`;
    const englishNameMatch = matchesEnglishCardNameSql(
      {
        gameKey:
          searchGameKey === undefined
            ? sql`(SELECT search_game.key FROM collections search_collection JOIN games search_game ON search_game.id = search_collection.game_id WHERE search_collection.id = cc.collection_id)`
            : sql`${searchGameKey}`,
        lang: sql`cc.card_lang`,
        setCode: sql`cc.card_set`,
        collectorNumber: sql`cc.card_collector_number`,
      },
      search,
    );
    conditions.push(englishNameMatch ? sql`(${searchTextMatch} OR ${englishNameMatch})` : searchTextMatch);
  }

  return conditions.length > 0 ? sql.join(conditions, sql` AND `) : sql`TRUE`;
}

export function cardFilterUsesCatalog({
  filters,
  search,
}: Pick<CollectionCardsQuery, "filters" | "search">): boolean {
  return (
    filters.colors.length > 0 ||
    filters.rarities.length > 0 ||
    cardQueryFiltersByFields({ filters }) ||
    !!search
  );
}

export function cardQueryUsesCatalog(
  query: CollectionCardsQuery,
  sortScope: CardSortScope,
): boolean {
  return (
    cardFilterUsesCatalog(query) ||
    parseCardSorts(query.sort, sortScope).some((parsed) => parsed.kind === "field")
  );
}

export function cardQueryFiltersByFields({ filters }: Pick<CollectionCardsQuery, "filters">): boolean {
  return (filters.fieldConditions?.length ?? 0) > 0;
}

function parseCardSorts(sort: string | null, sortScope: CardSortScope): ParsedCardSort[] {
  const parsed = splitCardSortKeys(sort).flatMap((sortKey) => {
    const single = parseSingleCardSort(sortKey, sortScope);
    return single ? [single] : [];
  });
  if (parsed[0]?.kind === "duplicates") return [parsed[0]];
  return parsed.filter((single) => single.kind !== "duplicates");
}

function parseCardSort(sort: string | null, sortScope: CardSortScope): ParsedCardSort | null {
  return parseCardSorts(sort, sortScope)[0] ?? null;
}

function parseSingleCardSort(
  sort: string,
  { fieldDefinitions, pricing }: CardSortScope,
): ParsedCardSort | null {
  const split = sort.lastIndexOf("-");
  const field = sort.slice(0, split);
  const dir = sort.slice(split + 1);
  if (dir !== "asc" && dir !== "desc") return null;

  if (field === CARD_DUPLICATES_SORT_FIELD) return { kind: "duplicates", dir };

  if (field === CARD_PRICE_CHANGE_SORT_FIELD) {
    return pricing ? { kind: "priceChange", pricing, dir } : null;
  }

  if (field === CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD) {
    return pricing ? { kind: "priceChangeAmount", pricing, dir } : null;
  }

  const currency = cardPriceSortCurrencyOf(field);
  if (currency) {
    return pricing ? { kind: "price", currency, pricing, dir } : null;
  }

  const meta = fieldDefinitions.find(
    (f) => f.field === field && SORTABLE_FIELD_TYPES.includes(f.type),
  );
  return meta ? { kind: "field", meta, dir } : null;
}

export function sortUsesStoredPrices(
  sort: string | null,
  sortScope: CardSortScope,
): boolean {
  return parseCardSorts(sort, sortScope).some((parsed) => {
    if (parsed.kind === "duplicates") return false;
    if (
      parsed.kind === "price" ||
      parsed.kind === "priceChange" ||
      parsed.kind === "priceChangeAmount"
    ) {
      return true;
    }
    const { path } = parsed.meta;
    return isCardPriceKey(path) || isCardPriceDetailKey(path.split(".")[0]);
  });
}

function duplicatesOrderSql(
  dir: "asc" | "desc",
  { copies, cardName, duplicateKey, scannedAt, id }: DuplicatesOrderColumns,
): SQL {
  const direction = dir === "asc" ? sql`ASC` : sql`DESC`;
  return sql`${copies} ${direction}, ${cardName} COLLATE "und-x-icu", ${duplicateKey}, ${scannedAt} DESC, ${id} DESC`;
}

export function cardOrderSql(
  sort: string | null,
  sortScope: CardSortScope,
  conditionScale?: ConditionScale,
): SQL {
  const parsed = parseCardSort(sort, sortScope);
  if (parsed?.kind === "duplicates") {
    return duplicatesOrderSql(parsed.dir, {
      copies: sql`count(*) OVER (PARTITION BY ${duplicateKeySql(conditionScale)})`,
      cardName: sql`cc.card_name`,
      duplicateKey: duplicateKeySql(conditionScale),
      scannedAt: sql`cc.scanned_at`,
      id: sql`cc.id`,
    });
  }
  const newestFirst = sql`cc.scanned_at DESC, cc.id DESC`;
  const sortKey = cardSortKeySql(sort, sortScope);
  return sortKey ? sql`${sortKey}, ${newestFirst}` : newestFirst;
}

export function cardSortKeySql(
  sort: string | null,
  sortScope: CardSortScope,
): SQL | null {
  const keys = parseCardSorts(sort, sortScope).flatMap((parsed) => {
    const key = parsedCardSortKeySql(parsed);
    return key ? [key] : [];
  });
  return keys.length > 0 ? sql.join(keys, sql`, `) : null;
}

function parsedCardSortKeySql(parsed: ParsedCardSort): SQL | null {
  if (parsed.kind === "duplicates") return null;
  const direction = parsed.dir === "asc" ? sql`ASC` : sql`DESC`;

  if (parsed.kind === "price") {
    const pricing = {
      ...parsed.pricing,
      source: cardPriceSortSource(parsed.currency, parsed.pricing.source),
    };
    return sql`${joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp")} ${direction} NULLS LAST`;
  }

  if (parsed.kind === "priceChange") {
    return sql`${joinedScannedCardPriceChangeRatioSql(parsed.pricing, CC_ALIAS_SQL_COLUMNS, "cp")} ${direction} NULLS LAST`;
  }

  if (parsed.kind === "priceChangeAmount") {
    return sql`${joinedScannedCardPriceChangeAmountSql(parsed.pricing, CC_ALIAS_SQL_COLUMNS, "cp")} ${direction} NULLS LAST`;
  }

  const { meta } = parsed;
  const value = fieldValueSql(meta.path);
  const text = sql`COALESCE(${value} #>> '{}', '')`;
  let key: SQL;
  if (meta.type === "numeric") {
    key = sql`(substring(${value} #>> '{}' from ${NUMERIC_PREFIX_SQL_PATTERN}::text))::float8`;
  } else if (meta.type === "enum" && meta.options) {
    const whens = meta.options.map(
      (option, i) =>
        sql`WHEN ${String(option.value)}::text THEN ${sql.raw(String(i))}`,
    );
    key =
      whens.length > 0
        ? sql`(CASE ${text} ${sql.join(whens, sql` `)} ELSE ${sql.raw(String(meta.options.length))} END)`
        : sql`0`;
  } else {
    key = sql`${text} COLLATE "und-x-icu"`;
  }

  return sql`${key} ${direction}`;
}

function rankedCardRowsCte(
  collection: CardsCollection,
  query: CollectionCardsQuery,
  keepScanId?: string,
): SQL {
  const source = sql`
      FROM collection_cards cc
      ${STORAGE_LOCATION_JOIN}
      ${cardQueryUsesCatalog(query, collection) ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
      ${sortUsesStoredPrices(query.sort, collection) ? cardPricesJoinSql("cp", collection, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE cc.collection_id = ${collection.id} AND ${collectionCardFilterSql(query, collection, keepScanId)}`;
  const parsedSort = parseCardSort(query.sort, collection);
  if (parsedSort?.kind === "duplicates") {
    const order = duplicatesOrderSql(parsedSort.dir, {
      copies: sql`counted.copies`,
      cardName: sql`counted.card_name`,
      duplicateKey: sql`counted.dup_key`,
      scannedAt: sql`counted.scanned_at`,
      id: sql`counted.id`,
    });
    return sql`
    ranked AS (
      SELECT
        counted.id, counted.guid, counted.location_id, counted.dup_key,
        row_number() OVER (ORDER BY ${order}) AS rn
      FROM (
        SELECT
          cc.id, cc.guid, cc.card_name, cc.scanned_at, sl.id AS location_id,
          ${duplicateKeySql(query.conditionScale)} AS dup_key,
          count(*) OVER (PARTITION BY ${duplicateKeySql(query.conditionScale)}) AS copies
        ${source}
      ) counted
    )`;
  }
  return sql`
    ranked AS (
      SELECT
        cc.id, cc.guid, sl.id AS location_id,
        ${duplicateKeySql(query.conditionScale)} AS dup_key,
        row_number() OVER (ORDER BY ${cardOrderSql(query.sort, collection, query.conditionScale)}) AS rn
      ${source}
    )`;
}

function rankedCardsCte(
  collection: CardsCollection,
  query: CollectionCardsQuery,
  keepScanId?: string,
): SQL {
  const entryKey = query.grouped ? sql`dup_key` : sql`guid`;
  return sql`
    ${rankedCardRowsCte(collection, query, keepScanId)},
    grouped AS (
      SELECT
        ranked.*,
        min(rn) OVER (PARTITION BY ${entryKey}) AS entry_rn,
        count(*) OVER (PARTITION BY ${entryKey})::int AS quantity,
        count(location_id) OVER (PARTITION BY ${entryKey})::int AS stored_count,
        array_agg(guid::text) OVER (
          PARTITION BY ${entryKey} ORDER BY rn
          ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
        ) AS scan_ids
      FROM ranked
    )`;
}

const ALTERNATIVE_MATCH_COLUMNS = sql`cc.alternative_matches`;
const ALTERNATIVE_MATCH_COUNT_COLUMNS = sql`NULL::jsonb AS alternative_matches,
  CASE WHEN jsonb_typeof(cc.alternative_matches) = 'array' THEN jsonb_array_length(cc.alternative_matches) ELSE 0 END AS alternative_match_count`;

function storedPricesColumnSql(collection: CardsCollection | undefined): SQL {
  if (!collection?.gameKey) return sql``;
  return sql`,
  (
    SELECT jsonb_build_object(
      'price', p.price,
      'priceFoil', p.price_foil,
      'priceEur', p.price_eur,
      'priceEurFoil', p.price_eur_foil,
      'priceCardKingdom', p.price_card_kingdom,
      'priceCardKingdomFoil', p.price_card_kingdom_foil,
      'priceManapool', p.price_manapool,
      'priceManapoolFoil', p.price_manapool_foil,
      'details', p.details
    )
    FROM card_prices p
    WHERE p.game_key = ${collection.gameKey}
      AND p.lang = COALESCE(cc.card_lang, ${collection.lang})
      AND p.card_id = cc.card_id
  ) AS stored_prices`;
}

function cardRowColumns(
  countsAlternativeMatches = false,
  collectionWithStoredPrices?: CardsCollection,
): SQL {
  return sql`
  cc.guid, cc.card, ${SCANNED_AT_MS} AS scanned_at_ms, cc.bin_number,
  cc.bin_emptied_at IS NOT NULL AS is_bin_emptied,
  cc.is_foil, cc.foil_type, cc.stamp, cc.condition, cc.cardmarket_condition, cc.language, cc.is_downloaded, cc.marketplace_listings, cc.ready_to_list_at IS NOT NULL AS is_ready_to_list,
  ${countsAlternativeMatches ? ALTERNATIVE_MATCH_COUNT_COLUMNS : ALTERNATIVE_MATCH_COLUMNS}, cc.is_corrected, cc.low_confidence_match, cc.route_reason, cc.is_reviewed, cc.is_auto_reviewed,
  cc.location_position, sl.guid::text AS location_guid, sl.name AS location_name,
      sl.batch_size AS location_batch_size${storedPricesColumnSql(collectionWithStoredPrices)}`;
}

const CARD_ROW_COLUMNS = cardRowColumns();

function toCard(row: CollectionCardRow) {
  const scanned = toScannedCard({
    guid: row.guid,
    card: row.card,
    scannedAt: new Date(row.scanned_at_ms),
    binNumber: row.bin_number,
    isBinEmptied: row.is_bin_emptied,
    isFoil: row.is_foil,
    foilType: row.foil_type,
    stamp: row.stamp,
    condition: row.condition,
    cardmarketCondition: row.cardmarket_condition,
    language: row.language,
    isDownloaded: row.is_downloaded,
    marketplaceListings: row.marketplace_listings,
    isReadyToList: row.is_ready_to_list,
    alternativeMatches: row.alternative_matches,
    isCorrected: row.is_corrected,
    lowConfidenceMatch: row.low_confidence_match,
    routeReason: row.route_reason,
    isReviewed: row.is_reviewed,
    isAutoReviewed: row.is_auto_reviewed,
    storageLocation: row.location_guid
      ? {
          guid: row.location_guid,
          name: row.location_name ?? "",
          position: row.location_position ?? 0,
          batchSize: row.location_batch_size ?? null,
        }
      : null,
  });
  return row.alternative_match_count == null
    ? scanned
    : { ...scanned, alternativeMatchCount: Number(row.alternative_match_count) };
}

async function loadUngroupedCardsPage(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
  page: number,
  pageSize: number,
  totalsAreLoadedSeparately: boolean,
  countsAlternativeMatches: boolean,
): Promise<CardsPageRows> {
  const filter = collectionCardFilterSql(query, collection);
  const columns = cardRowColumns(countsAlternativeMatches, collection);
  if (totalsAreLoadedSeparately) {
    const pageResult = await tx.execute(sql`
      SELECT ${columns},
        ARRAY[cc.guid::text] AS scan_ids,
        1::int AS quantity,
        (CASE WHEN sl.id IS NULL THEN 0 ELSE 1 END)::int AS stored_count
      FROM collection_cards cc
      ${STORAGE_LOCATION_JOIN}
      ${cardQueryUsesCatalog(query, collection) ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
      ${sortUsesStoredPrices(query.sort, collection) ? cardPricesJoinSql("cp", collection, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE cc.collection_id = ${collection.id} AND ${filter}
      ORDER BY ${cardOrderSql(query.sort, collection, query.conditionScale)}
      LIMIT ${pageSize}::int OFFSET ${page * pageSize}::int
    `);
    return {
      rows: pageResult.rows as unknown as CardsPageRow[],
      totals: undefined,
    };
  }
  const result = await tx.execute(sql`
    WITH totals AS (
      SELECT count(*)::int AS total_entries
      FROM collection_cards cc
      ${cardFilterUsesCatalog(query) ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
      WHERE cc.collection_id = ${collection.id} AND ${filter}
    )
    SELECT ${columns},
      ARRAY[cc.guid::text] AS scan_ids,
      1::int AS quantity,
      (CASE WHEN sl.id IS NULL THEN 0 ELSE 1 END)::int AS stored_count,
      totals.total_entries,
      totals.total_entries AS total_cards
    FROM collection_cards cc
    ${STORAGE_LOCATION_JOIN}
    ${cardQueryUsesCatalog(query, collection) ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
    ${sortUsesStoredPrices(query.sort, collection) ? cardPricesJoinSql("cp", collection, CC_ALIAS_SQL_COLUMNS) : sql``}
    CROSS JOIN totals
    WHERE cc.collection_id = ${collection.id} AND ${filter}
    ORDER BY ${cardOrderSql(query.sort, collection, query.conditionScale)}
    LIMIT ${pageSize}::int OFFSET ${page * pageSize}::int
  `);
  const rows = result.rows as unknown as CardsPageRow[];
  if (rows[0] || page === 0) return { rows, totals: rows[0] };
  const totalCount = await loadCardsCount(
    tx,
    collection,
    filter,
    cardFilterUsesCatalog(query),
  );
  return {
    rows,
    totals: { total_entries: totalCount, total_cards: totalCount },
  };
}

async function loadGroupedCardsPage(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
  page: number,
  pageSize: number,
  countsAlternativeMatches: boolean,
): Promise<CardsPageRows> {
  const cte = rankedCardsCte(collection, query);
  const result = await tx.execute(sql`
    WITH ${cte},
    page AS (
      SELECT id, entry_rn, scan_ids, quantity, stored_count,
        count(*) OVER ()::int AS total_entries,
        sum(quantity) OVER ()::int AS total_cards
      FROM grouped
      WHERE rn = entry_rn
      ORDER BY entry_rn
      LIMIT ${pageSize}::int OFFSET ${page * pageSize}::int
    )
    SELECT ${cardRowColumns(countsAlternativeMatches, collection)},
      page.scan_ids, page.quantity, page.stored_count,
      page.total_entries, page.total_cards
    FROM page
    JOIN collection_cards cc ON cc.id = page.id
    ${STORAGE_LOCATION_JOIN}
    ORDER BY page.entry_rn
  `);
  const rows = result.rows as unknown as CardsPageRow[];
  return {
    rows,
    totals: rows[0] ?? (page > 0 ? await loadCardTotals(tx, cte) : undefined),
  };
}

export async function loadUnhydratedCardsPage(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
  page: number,
  pageSize: number,
  {
    ungroupedTotalsAreLoadedSeparately = false,
    countsAlternativeMatches = false,
  }: UnhydratedCardsPageOptions = {},
): Promise<CollectionCardsPageEntries> {
  const { rows, totals } = query.grouped
    ? await loadGroupedCardsPage(tx, collection, query, page, pageSize, countsAlternativeMatches)
    : await loadUngroupedCardsPage(
        tx,
        collection,
        query,
        page,
        pageSize,
        ungroupedTotalsAreLoadedSeparately,
        countsAlternativeMatches,
      );
  return toCardsPageEntries(collection, rows, totals);
}

function toCardsPageEntries(
  collection: CardsCollection,
  rows: CardsPageEntryRow[],
  totals: CardsPageTotals | undefined,
): CollectionCardsPageEntries {
  const items = rows.map((row) => ({
    ...toCard(row),
    scanIds: row.scan_ids,
    quantity: row.quantity,
    storedCount: row.stored_count,
  }));
  return {
    items,
    totalEntries: totals?.total_entries ?? 0,
    totalCards: totals?.total_cards ?? 0,
    storedPrices: collection.gameKey
      ? storedScanPricesFromRows(
          collection.lang,
          items.map((item, index) => ({ card: item.card, prices: rows[index].stored_prices ?? null })),
        )
      : undefined,
  };
}

export async function loadGroupedCardRanking(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
): Promise<CachedGroupedCardRanking> {
  const result = await tx.execute(sql`
    WITH ${rankedCardRowsCte(collection, query)}
    SELECT id AS row_id,
      (location_id IS NOT NULL) AS is_stored,
      (min(rn) OVER (PARTITION BY dup_key))::int AS entry_rank
    FROM ranked
    ORDER BY rn
    LIMIT ${GROUPED_CARD_RANKING_CACHE_MAX_ROWS + 1}::int
  `);
  const rows = result.rows as unknown as GroupedCardRankingRow[];
  if (rows.length > GROUPED_CARD_RANKING_CACHE_MAX_ROWS) {
    return { isTooLargeToCache: true };
  }
  return { isTooLargeToCache: false, ranking: buildGroupedCardRanking(rows) };
}

export async function loadGroupedCardsPageFromRanking(
  tx: Transaction,
  collection: CardsCollection,
  rankingPage: GroupedCardRankingPage,
  countsAlternativeMatches = false,
): Promise<CollectionCardsPageEntries> {
  const representativeRowIds = rankingPage.entries.map(
    (entry) => entry.representativeRowId,
  );
  const otherMemberRowIds = rankingPage.entries.flatMap((entry) =>
    entry.memberRowIds.slice(1),
  );
  const representatives =
    representativeRowIds.length === 0
      ? []
      : ((
          await tx.execute(sql`
            SELECT ${cardRowColumns(countsAlternativeMatches, collection)}, cc.id AS row_id
            FROM collection_cards cc
            ${STORAGE_LOCATION_JOIN}
            WHERE cc.collection_id = ${collection.id}
              AND cc.id = ANY(${integerArraySql(representativeRowIds)})
          `)
        ).rows as unknown as GroupedCardRepresentativeRow[]);
  const otherMembers =
    otherMemberRowIds.length === 0
      ? []
      : ((
          await tx.execute(sql`
            SELECT cc.id AS row_id, cc.guid::text AS guid
            FROM collection_cards cc
            WHERE cc.collection_id = ${collection.id}
              AND cc.id = ANY(${integerArraySql(otherMemberRowIds)})
          `)
        ).rows as unknown as GroupedCardMemberRow[]);
  return toCardsPageEntries(
    collection,
    groupedCardPageRows(rankingPage, representatives, otherMembers),
    {
      total_entries: rankingPage.totalEntries,
      total_cards: rankingPage.totalCards,
    },
  );
}

export async function loadCardCopies(
  tx: Transaction,
  collection: CardsCollection,
  cardIds: string[],
  limit: number,
): Promise<ScannedCard[]> {
  if (cardIds.length === 0) return [];
  const result = await tx.execute(sql`
    SELECT ${CARD_ROW_COLUMNS}
    FROM collection_cards cc
    ${STORAGE_LOCATION_JOIN}
    LEFT JOIN intake_lots il ON il.id = cc.intake_lot_id
    WHERE cc.collection_id = ${collection.id}
      AND cc.card_id = ${anyOf(cardIds)}
      AND (il.id IS NULL OR il.status = 'accepted')
    ORDER BY array_position(${pgTextArray(cardIds)}::text[], cc.card_id),
      (sl.id IS NULL), sl.name, cc.location_position, cc.scanned_at DESC, cc.id DESC
    LIMIT ${limit}::int
  `);
  return hydrateSavedScans(
    collection,
    (result.rows as unknown as CollectionCardRow[]).map(toCard),
    { includeRaw: true },
  );
}

async function loadCardTotals(
  tx: Transaction,
  cte: SQL,
): Promise<{ total_cards: number; total_entries: number } | undefined> {
  const totals = await tx.execute(sql`
    WITH ${cte}
    SELECT
      count(*)::int AS total_cards,
      (count(*) FILTER (WHERE rn = entry_rn))::int AS total_entries
    FROM grouped
  `);
  return totals.rows[0] as unknown as
    | { total_cards: number; total_entries: number }
    | undefined;
}

export async function loadCardPosition(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
  scanId: string,
) {
  const result = await tx.execute(sql`
    WITH ${rankedCardsCte(collection, query, scanId)},
    nav AS (
      SELECT
        grouped.*,
        (row_number() OVER (ORDER BY entry_rn, rn) - 1)::int AS pos,
        count(*) OVER ()::int AS total,
        (row_number() OVER (PARTITION BY dup_key ORDER BY rn) - 1)::int AS copy_index,
        count(*) OVER (PARTITION BY dup_key)::int AS copy_count
      FROM grouped
    )
    SELECT
      ${CARD_ROW_COLUMNS},
      target.pos, target.total, target.copy_index, target.copy_count,
      (SELECT guid::text FROM nav WHERE nav.pos = target.pos - 1) AS prev_scan_id,
      (SELECT guid::text FROM nav WHERE nav.pos = target.pos + 1) AS next_scan_id
    FROM nav target
    JOIN collection_cards cc ON cc.id = target.id
    ${STORAGE_LOCATION_JOIN}
    WHERE target.guid = ${scanId}::uuid
  `);

  const row = result.rows[0] as unknown as
    | (CollectionCardRow & {
        pos: number;
        total: number;
        copy_index: number;
        copy_count: number;
        prev_scan_id: string | null;
        next_scan_id: string | null;
      })
    | undefined;
  if (!row) return null;
  const [entry] = await hydrateSavedScans(collection, [toCard(row)], {
    includeRaw: true,
  });
  return {
    entry,
    index: row.pos,
    total: row.total,
    prevScanId: row.prev_scan_id,
    nextScanId: row.next_scan_id,
    copyIndex: row.copy_index,
    copyCount: row.copy_count,
  };
}

export async function loadCardIds(
  tx: Transaction,
  collection: CardsCollection,
  query: CollectionCardsQuery,
): Promise<string[]> {
  const result = await tx.execute(sql`
    WITH ${rankedCardsCte(collection, query)}
    SELECT guid::text AS guid FROM grouped ORDER BY entry_rn, rn
  `);
  return (result.rows as unknown as { guid: string }[]).map((row) => row.guid);
}

export async function loadAllCards(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  onlyScanIds?: string[],
  { includesAlternativeMatches = true }: LoadAllCardsOptions = {},
) {
  const result = await tx.execute(sql`
    SELECT cc.guid, (${cardWithoutSavedPricesSql(sql`cc.card`)} || COALESCE(${joinedCardPricesJsonSql()}, '{}'::jsonb)) AS card,
      ${SCANNED_AT_MS} AS scanned_at_ms, cc.bin_number,
      cc.bin_emptied_at IS NOT NULL AS is_bin_emptied,
      cc.is_foil, cc.foil_type, cc.stamp, cc.condition, cc.cardmarket_condition, cc.language, cc.is_downloaded, cc.marketplace_listings, cc.ready_to_list_at IS NOT NULL AS is_ready_to_list,
      ${includesAlternativeMatches ? sql`cc.alternative_matches` : sql`NULL::jsonb`} AS alternative_matches, cc.is_corrected, cc.low_confidence_match, cc.route_reason, cc.is_reviewed, cc.is_auto_reviewed,
      cc.location_position, sl.guid::text AS location_guid, sl.name AS location_name,
      sl.batch_size AS location_batch_size
    FROM collection_cards cc
    ${cardPricesJoinSql("cp", collection, CC_ALIAS_SQL_COLUMNS)}
    ${STORAGE_LOCATION_JOIN}
    WHERE cc.collection_id = ${collection.id}
      ${onlyScanIds ? sql`AND cc.guid = ANY(${uuidArraySql(onlyScanIds)})` : sql``}
    ORDER BY cc.scanned_at DESC, cc.id DESC
  `);
  return hydrateSavedScans(
    collection,
    (result.rows as unknown as CollectionCardRow[]).map(toCard),
    { includeRaw: true },
  );
}

export async function loadStoredCardCount(
  tx: Transaction,
  collectionId: number,
  scanIds: string[],
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS stored_count
    FROM collection_cards cc
    JOIN storage_locations sl ON sl.id = cc.location_id AND NOT sl.is_deleted
    WHERE cc.collection_id = ${collectionId}
      AND cc.guid = ANY(${uuidArraySql(scanIds)})
  `);
  return (result.rows[0] as unknown as { stored_count: number }).stored_count;
}

function cardStatsJsonSql(source: SQL): SQL {
  return sql`(
    SELECT jsonb_build_object(
      'totalCount', count(*)::int,
      'uniqueCount', count(DISTINCT card_key)::int,
      'totalValue', COALESCE(sum(price) FILTER (WHERE price > 0), 0)::float8,
      'priceableCount', (count(*) FILTER (WHERE price > 0))::int
    ) FROM ${source}
  ) || jsonb_build_object(
    'mostValuable', (
      SELECT json_build_object('name', name, 'price', price)
      FROM ${source} WHERE price > 0
      ORDER BY price DESC, scanned_at DESC LIMIT 1
    ),
    'sets', (
      SELECT COALESCE(json_agg(s), '[]'::json) FROM (
        SELECT
          set_code AS code,
          (array_agg(set_name ORDER BY scanned_at DESC))[1] AS name,
          count(*)::int AS count,
          sum(price)::float8 AS value
        FROM ${source} GROUP BY set_code
      ) s
    ),
    'rarities', (
      SELECT COALESCE(json_agg(r), '[]'::json) FROM (
        SELECT rarity AS key, count(*)::int AS count
        FROM ${source} WHERE COALESCE(rarity, '') <> ''
        GROUP BY rarity
      ) r
    ),
    'colors', (
      SELECT COALESCE(json_agg(c), '[]'::json) FROM (
        ${cardColorCountsSql(source)}
      ) c
    ),
    'foilTypes', (
      SELECT COALESCE(json_agg(ft), '[]'::json) FROM (
        SELECT COALESCE(foil_type, 'Foil') AS key, count(*)::int AS count
        FROM ${source} WHERE foil_type IS NOT NULL OR is_foil
        GROUP BY COALESCE(foil_type, 'Foil')
      ) ft
    ),
    'conditions', (
      SELECT COALESCE(json_agg(cd), '[]'::json) FROM (
        SELECT condition AS key, count(*)::int AS count
        FROM ${source} WHERE condition IS NOT NULL
        GROUP BY condition
      ) cd
    ),
    'cardmarketConditions', (
      SELECT COALESCE(json_agg(cmd), '[]'::json) FROM (
        SELECT cardmarket_condition AS key, count(*)::int AS count
        FROM ${source}
        GROUP BY cardmarket_condition
      ) cmd
    ),
    'languages', (
      SELECT COALESCE(json_agg(lg), '[]'::json) FROM (
        SELECT language AS key, count(*)::int AS count
        FROM ${source} WHERE language IS NOT NULL
        GROUP BY language
      ) lg
    ),
    'foilCount', (SELECT count(*) FILTER (WHERE is_foil)::int FROM ${source}),
    'nonFoilCount', (SELECT count(*) FILTER (WHERE NOT is_foil)::int FROM ${source})
  )`;
}

function collectionStatsSource(collection: {
  id: number;
  gameKey: string | null;
  lang: string;
}): CardStatsSource {
  return {
    scope: collection,
    joins: sql``,
    where: sql`cc.collection_id = ${collection.id}`,
  };
}

function cardStatsCtesSql(
  source: CardStatsSource,
  filter: SQL,
  pricing: OrgPricing,
  filterReadsCatalogData = false,
): SQL {
  const price = sql`COALESCE(${joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp")}, 0)`;
  const keys = sql.raw(CARD_STATS_KEYS_CTE);
  return sql`
    ${keys} AS MATERIALIZED (
      SELECT DISTINCT (${source.scope.gameKey})::text AS game_key,
        COALESCE(cc.card_lang, ${source.scope.lang}) AS lang, cc.card_id
      FROM collection_cards cc
      ${source.joins}
      WHERE ${source.where}
    ),
    ${sql.raw(CARD_STATS_PRICES_CTE)} AS MATERIALIZED (
      SELECT cp.*
      FROM ${keys} k
      JOIN card_prices cp ON cp.game_key = k.game_key AND cp.lang = k.lang AND cp.card_id = k.card_id
    ),
    ${sql.raw(CARD_STATS_CATALOG_CTE)} AS MATERIALIZED (
      SELECT cat.game_key, cat.lang, cat.card_id, cat.set_name, cat.rarity,
        cat.color_identity, cat.search_text${filterReadsCatalogData ? sql`, cat.data` : sql``}
      FROM ${keys} k
      JOIN cards cat ON cat.game_key = k.game_key AND cat.lang = k.lang AND cat.card_id = k.card_id
    ),
    base AS MATERIALIZED (
    SELECT cc.card_id AS card_key, cc.card_name AS name, cc.card_set AS set_code,
      ${CATALOG_CC_ALIAS_COLUMNS.setName} AS set_name, ${CATALOG_CC_ALIAS_COLUMNS.rarity} AS rarity,
      ${CATALOG_CC_ALIAS_COLUMNS.colorIdentity} AS colors,
      cc.is_foil, cc.foil_type, cc.scanned_at, cc.condition, ${cardmarketConditionSql("cc")} AS cardmarket_condition,
      COALESCE(cc.language, cc.card_lang, ${source.scope.lang}) AS language,
      ${price} AS price, (${filter}) AS in_filter
    FROM collection_cards cc
    ${source.joins}
    ${cardPricesJoinSql("cp", source.scope, CC_ALIAS_SQL_COLUMNS, CARD_STATS_PRICES_CTE)}
    ${cardCatalogJoinSql(source.scope, CC_ALIAS_SQL_COLUMNS, CARD_CATALOG_ALIAS, CARD_STATS_CATALOG_CTE)}
    WHERE ${source.where}
    )
  `;
}

export async function loadCardsCount(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  filter: SQL,
  usesCatalog: boolean,
): Promise<number> {
  const result = await tx.execute(sql`
    SELECT count(*)::int AS total_count
    FROM collection_cards cc
    ${usesCatalog ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
    WHERE cc.collection_id = ${collection.id} AND (${filter})
  `);
  return (result.rows[0] as unknown as { total_count: number }).total_count;
}

export async function loadScanTimelineBuckets(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  filter: SQL,
  usesCatalog: boolean,
  grouping: ScanTimelineGrouping,
  timeZone: string,
): Promise<ScanTimelineBucket[]> {
  const bucketKeyFormat = grouping === "day" ? "YYYY-MM-DD" : 'YYYY-MM-DD"T"HH24';
  const result = await tx.execute(sql`
    SELECT
      to_char((cc.scanned_at AT TIME ZONE 'UTC') AT TIME ZONE ${timeZone}, ${bucketKeyFormat}) AS bucket_key,
      count(*)::int AS card_count
    FROM collection_cards cc
    ${usesCatalog ? cardCatalogJoinSql(collection, CC_ALIAS_SQL_COLUMNS) : sql``}
    WHERE cc.collection_id = ${collection.id} AND (${filter})
    GROUP BY 1
    ORDER BY 1 DESC
  `);
  return (
    result.rows as unknown as { bucket_key: string; card_count: number }[]
  ).map((row) => ({ bucketKey: row.bucket_key, cardCount: row.card_count }));
}

export async function loadCardStats(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  filter: SQL,
  pricing: OrgPricing,
  filterReadsCatalogData = false,
): Promise<{ all: CardStatsAggregate; filtered: CardStatsAggregate }> {
  const result = await tx.execute(sql`
    WITH ${cardStatsCtesSql(collectionStatsSource(collection), filter, pricing, filterReadsCatalogData)},
    filtered AS (SELECT * FROM base WHERE in_filter)
    SELECT
      ${cardStatsJsonSql(sql`base`)} AS all_stats,
      ${cardStatsJsonSql(sql`filtered`)} AS filtered_stats
  `);
  const row = result.rows[0] as unknown as {
    all_stats: CardStatsAggregate;
    filtered_stats: CardStatsAggregate;
  };
  return { all: row.all_stats, filtered: row.filtered_stats };
}

export function loadAllCardStats(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  pricing: OrgPricing,
): Promise<CardStatsAggregate> {
  return loadCardStatsForSource(tx, collectionStatsSource(collection), pricing);
}

export async function loadCardStatsForSource(
  tx: Transaction,
  source: CardStatsSource,
  pricing: OrgPricing,
): Promise<CardStatsAggregate> {
  const result = await tx.execute(sql`
    WITH ${cardStatsCtesSql(source, sql`true`, pricing)}
    SELECT ${cardStatsJsonSql(sql`base`)} AS all_stats
  `);
  const row = result.rows[0] as unknown as { all_stats: CardStatsAggregate };
  return row.all_stats;
}

function binWindowsJoin(collectionId: number, bins: BinWindow[]): SQL {
  return sql`
    FROM jsonb_to_recordset(${JSON.stringify(bins)}::jsonb)
      AS b("binNumber" int)
    JOIN collection_cards cc
      ON cc.collection_id = ${collectionId}
      AND cc.bin_number = b."binNumber"
      AND cc.bin_emptied_at IS NULL
      AND cc.location_id IS NULL`;
}

function binCountsSql(collectionId: SQL, bins: BinWindow[]): SQL {
  return sql`
    SELECT b."binNumber" AS bin_number, bin_stack.count, bin_stack.storage_batch_starts
    FROM jsonb_to_recordset(${JSON.stringify(bins)}::jsonb)
      AS b("binNumber" int)
    CROSS JOIN LATERAL (
      WITH stacked AS MATERIALIZED (
        SELECT cc.scanned_at, 'card' AS kind, cc.id, cc.starts_storage_batch
        FROM collection_cards cc
        WHERE cc.collection_id = ${collectionId}
          AND cc.bin_number = b."binNumber"
          AND cc.bin_emptied_at IS NULL
          AND cc.location_id IS NULL
        UNION ALL
        SELECT u.scanned_at, 'unmatched' AS kind, u.id, u.starts_storage_batch
        FROM unmatched_cards u
        WHERE u.collection_id = ${collectionId}
          AND u.bin_number = b."binNumber"
          AND u.is_deleted = false
          AND u.bin_emptied_at IS NULL
      )
      SELECT
        (SELECT count(*) FROM stacked)::int AS count,
        (
          SELECT array_agg(
            (
              SELECT count(*) FROM stacked earlier
              WHERE (earlier.scanned_at, earlier.kind, earlier.id)
                < (batch_start.scanned_at, batch_start.kind, batch_start.id)
            )::int
            ORDER BY batch_start.scanned_at, batch_start.kind, batch_start.id
          )
          FROM stacked batch_start
          WHERE batch_start.starts_storage_batch
        ) AS storage_batch_starts
    ) bin_stack`;
}

function toBinCounts(rows: BinCountRow[]) {
  return rows.map((row) => ({
    binNumber: row.bin_number,
    count: row.count,
    ...(row.storage_batch_starts?.length
      ? { storageBatchStarts: row.storage_batch_starts }
      : {}),
  }));
}

export async function loadBinCounts(
  tx: Transaction,
  collectionId: number,
  bins: BinWindow[],
) {
  if (bins.length === 0) return [];
  const result = await tx.execute(binCountsSql(sql`${collectionId}`, bins));
  return toBinCounts(result.rows as unknown as BinCountRow[]);
}

export async function loadCollectionBinCounts(
  tx: Transaction,
  collectionGuid: string,
  orgId: string,
  bins: BinWindow[],
) {
  if (!isUuid(collectionGuid)) return null;
  const result = await tx.execute(sql`
    SELECT bin_counts.bin_number, bin_counts.count, bin_counts.storage_batch_starts
    FROM collections col
    LEFT JOIN LATERAL (${binCountsSql(sql`col.id`, bins)}) bin_counts ON true
    WHERE col.guid = ${collectionGuid}::uuid
      AND col.org_id = ${orgId}
      AND col.is_deleted = false
  `);
  if (result.rows.length === 0) return null;
  return toBinCounts(
    (result.rows as unknown as (BinCountRow | { bin_number: null })[]).filter(
      (row): row is BinCountRow => row.bin_number !== null,
    ),
  );
}

export async function loadBinContents(
  tx: Transaction,
  collection: { id: number; gameKey: string | null; lang: string },
  bins: BinWindow[],
) {
  if (bins.length === 0) return [];
  const collectionId = collection.id;
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS guid, cc.bin_number,
      ${cardWithStoredPricesSql(sql`cc.card`, CC_ALIAS_SQL_COLUMNS)} AS card, cc.is_foil, cc.foil_type,
      ${SCANNED_AT_MS} AS scanned_at_ms
    ${binWindowsJoin(collectionId, bins)}
    ORDER BY cc.scanned_at DESC, cc.id DESC
  `);
  const contents = (
    result.rows as unknown as {
      guid: string;
      bin_number: number;
      card: GroupedScannedCard["card"];
      is_foil: boolean;
      foil_type: string | null;
      scanned_at_ms: number;
    }[]
  ).map((row) => ({
    scanId: row.guid,
    binNumber: row.bin_number,
    scannedAt: row.scanned_at_ms,
    card: row.card,
    isFoil: row.is_foil,
    foilType: row.foil_type ?? undefined,
  }));
  return hydrateSavedScans(collection, contents, { includeRaw: true });
}

export async function loadCollectionCopyCounts(
  tx: Transaction,
  collectionId: number,
  { includesSetCards }: { includesSetCards: boolean },
): Promise<CollectionCopyCountsResponse> {
  const counts = await loadPrintingAndNameCopyCounts(tx, collectionId);
  return includesSetCards
    ? { ...counts, setCards: await loadSetCardCopyCounts(tx, collectionId) }
    : counts;
}

async function loadSetCardCopyCounts(
  tx: Transaction,
  collectionId: number,
): Promise<[string, number][]> {
  const result = await tx.execute(sql`
    SELECT cc.card_id, cc.card_set, cc.card_collector_number,
      min(cc.card_name) AS card_name, count(*)::int AS copies
    FROM collection_cards cc
    WHERE cc.collection_id = ${collectionId}
    GROUP BY cc.card_id, cc.card_set, cc.card_collector_number
  `);
  const rows = result.rows as unknown as {
    card_id: string;
    card_set: string | null;
    card_collector_number: string | null;
    card_name: string | null;
    copies: number;
  }[];
  const copiesByKey = new Map<string, number>();
  for (const row of rows) {
    const key = setCardKey({
      id: row.card_id,
      set: row.card_set,
      collectorNumber: row.card_collector_number,
      name: row.card_name,
    });
    if (key) copiesByKey.set(key, (copiesByKey.get(key) ?? 0) + row.copies);
  }
  return [...copiesByKey];
}

async function loadPrintingAndNameCopyCounts(
  tx: Transaction,
  collectionId: number,
): Promise<CollectionCopyCountsResponse> {
  const result = await tx.execute(sql`
    SELECT cc.card_id, cc.card_name, GROUPING(cc.card_id) = 1 AS is_name_count,
      count(*)::int AS copies
    FROM collection_cards cc
    WHERE cc.collection_id = ${collectionId}
    GROUP BY GROUPING SETS ((cc.card_id), (cc.card_name))
  `);
  const rows = result.rows as unknown as {
    card_id: string | null;
    card_name: string | null;
    is_name_count: boolean;
    copies: number;
  }[];
  const counts: CollectionCopyCountsResponse = { printings: [], names: [] };
  for (const row of rows) {
    if (row.is_name_count) {
      if (row.card_name) counts.names.push([row.card_name, row.copies]);
    } else if (row.card_id) {
      counts.printings.push([row.card_id, row.copies]);
    }
  }
  return counts;
}
