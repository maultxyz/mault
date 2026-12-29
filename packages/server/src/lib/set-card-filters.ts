import {
  CARD_COLORLESS_FILTER_KEY,
  DEFAULT_CARD_CONDITION,
  EMPTY_CARD_FILTERS,
  type CardFilters,
  type FieldMeta,
  type SetCardFacets,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { cardFilterSql, isUnfilteredCardsQuery } from "../routes/collections/cards-query";
import { cardCatalogJoinSql } from "./card-catalog-sql";
import { cardPricesJoinSql, joinedScannedCardPriceSql } from "./card-price-sql";
import { CARD_CATALOG_ALIAS } from "./constants/saved-cards";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import type { ScannedCardSqlColumns } from "./interfaces/card-prices";
import type {
  CatalogSetCards,
  SetCardFilterParts,
  SetCardPlacesByKey,
  SetCompletionScope,
  SetCopies,
} from "./interfaces/set-completion";
import { summarizePublicCardFacetRows } from "./public-card-facets";
import { ownedCardsSql, setCardKeySql } from "./set-completion";
import { pgTextArray } from "./sql-arrays";

function isUnfiltered(filters: CardFilters): boolean {
  return isUnfilteredCardsQuery({ search: "", sort: null, filters, grouped: false, unreviewed: false });
}

export function splitSetCardFilters(filters: CardFilters): SetCardFilterParts {
  const { colors, colorMatch, fieldConditions, rarities, minPrice, maxPrice, ...rest } = filters;
  const catalog = { ...EMPTY_CARD_FILTERS, colors, colorMatch, fieldConditions, rarities };
  const copies = { ...EMPTY_CARD_FILTERS, ...rest, sets: [] };
  return {
    catalog,
    copies,
    price: { minPrice, maxPrice },
    hasCatalogFilters: colors.length > 0 || rarities.length > 0 || (fieldConditions?.length ?? 0) > 0,
    hasCopyFilters: !isUnfiltered(copies),
    hasPriceFilter: minPrice !== null || maxPrice !== null,
  };
}

function filterSql(filters: CardFilters, fieldDefinitions: FieldMeta[] = []): SQL {
  return cardFilterSql(
    { search: "", sort: null, filters, grouped: false, unreviewed: false },
    undefined,
    null,
    null,
    fieldDefinitions,
  );
}

function isInPriceRangeSql(price: SQL, { minPrice, maxPrice }: SetCardFilterParts["price"]): SQL {
  const bounds = [
    ...(minPrice === null ? [] : [sql`${price} >= ${minPrice}::float8`]),
    ...(maxPrice === null ? [] : [sql`${price} <= ${maxPrice}::float8`]),
  ];
  return bounds.length > 0 ? sql`(${sql.join(bounds, sql` AND `)})` : sql`TRUE`;
}

function nearMintCatalogCardColumns(): ScannedCardSqlColumns {
  const none = sql`NULL::text`;
  const foilOnlyFoilType = sql`(cp.details ->> 'foilOnlyFoilType')`;
  return {
    ...CC_ALIAS_SQL_COLUMNS,
    cardId: sql`cat.card_id`,
    cardLang: sql`cat.lang`,
    language: none,
    isFoil: sql`(${foilOnlyFoilType} IS NOT NULL)`,
    foilType: foilOnlyFoilType,
    stamp: none,
    condition: sql`${DEFAULT_CARD_CONDITION}::text`,
  };
}

function catalogMarketPriceSql({ pricing }: SetCompletionScope): SQL<number | null> {
  return joinedScannedCardPriceSql(pricing, nearMintCatalogCardColumns(), "cp");
}

export async function loadSetCardMarketPrices(
  scope: SetCompletionScope,
  { cards }: CatalogSetCards,
): Promise<Map<string, number | null>> {
  const result = await db.execute<{ card_id: string; market_price: number | null }>(sql`
    SELECT cp.card_id, ${catalogMarketPriceSql(scope)} AS market_price
    FROM card_prices cp
    WHERE cp.game_key = ${scope.gameKey} AND cp.lang = ${scope.lang}
      AND cp.card_id = ANY(${pgTextArray(cards.map(({ cardId }) => cardId))}::text[])
  `);
  return new Map(result.rows.map((row) => [row.card_id, row.market_price]));
}

export async function loadSetCopies(
  tx: Transaction,
  scope: SetCompletionScope,
  setCode: string,
  { copies, price, hasPriceFilter }: SetCardFilterParts,
): Promise<SetCopies> {
  const catalogScope = { gameKey: sql`${scope.gameKey}`, lang: sql`col.lang` };
  const copyPrice = joinedScannedCardPriceSql(scope.pricing, CC_ALIAS_SQL_COLUMNS, "cp");
  const result = await tx.execute<{
    card_key: string;
    condition: string;
    language: string;
    is_foil: boolean;
    foil_type: string | null;
    has_match: boolean;
    count: number;
  }>(sql`
    SELECT ${setCardKeySql(CARD_CATALOG_ALIAS)} AS card_key, cc.condition,
      coalesce(cc.language, cc.card_lang, col.lang) AS language, cc.is_foil,
      coalesce(cc.foil_type, CASE WHEN cc.is_foil THEN 'Foil' END) AS foil_type,
      coalesce(bool_or(${filterSql(copies)} AND ${isInPriceRangeSql(copyPrice, price)}), false) AS has_match,
      count(*)::int AS count
    ${ownedCardsSql(
      scope,
      sql`${cardCatalogJoinSql(catalogScope, CC_ALIAS_SQL_COLUMNS)}
        ${hasPriceFilter ? cardPricesJoinSql("cp", catalogScope, CC_ALIAS_SQL_COLUMNS) : sql``}`,
    )}
      AND lower(cat.set_code) = ${setCode.trim().toLowerCase()}
    GROUP BY 1, 2, 3, 4, 5
  `);
  const foilTypeCounts = new Map<string, number>();
  for (const { foil_type, count } of result.rows) {
    if (foil_type) foilTypeCounts.set(foil_type, (foilTypeCounts.get(foil_type) ?? 0) + count);
  }
  return {
    facets: {
      ...summarizePublicCardFacetRows(result.rows),
      foilTypes: [...foilTypeCounts].map(([key, count]) => ({ key, count })),
    },
    matchingKeys: new Set(result.rows.filter((row) => row.has_match).map((row) => row.card_key)),
  };
}

function countByKey(keys: string[]): { key: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts].map(([key, count]) => ({ key, count }));
}

export function setCardFacets({ cards }: CatalogSetCards, copies: SetCopies["facets"]): SetCardFacets {
  return {
    ...copies,
    rarities: countByKey(cards.flatMap(({ rarity }) => (rarity ? [rarity] : []))),
    colors: countByKey(
      cards.flatMap(({ colorIdentity }) => (colorIdentity.length > 0 ? colorIdentity : [CARD_COLORLESS_FILTER_KEY])),
    ),
  };
}

async function loadMatchingCatalogCards(
  scope: SetCompletionScope,
  { cards }: CatalogSetCards,
  { catalog, price, hasCatalogFilters, hasPriceFilter }: SetCardFilterParts,
): Promise<Map<string, boolean>> {
  if (!hasCatalogFilters && !hasPriceFilter) return new Map(cards.map(({ cardId }) => [cardId, true]));
  const result = await db.execute<{ card_id: string; is_in_price_range: boolean | null }>(sql`
    SELECT cat.card_id, ${isInPriceRangeSql(catalogMarketPriceSql(scope), price)} AS is_in_price_range
    FROM cards cat
    LEFT JOIN collection_cards cc ON FALSE
    ${
      hasPriceFilter
        ? sql`LEFT JOIN card_prices cp ON cp.game_key = cat.game_key AND cp.lang = cat.lang AND cp.card_id = cat.card_id`
        : sql``
    }
    WHERE cat.game_key = ${scope.gameKey} AND cat.lang = ${scope.lang}
      AND cat.card_id = ANY(${pgTextArray(cards.map(({ cardId }) => cardId))}::text[])
      AND ${filterSql(catalog, scope.fieldDefinitions)}
  `);
  return new Map(result.rows.map((row) => [row.card_id, row.is_in_price_range === true]));
}

export async function loadMatchingSetCardIds(
  scope: SetCompletionScope,
  catalogSet: CatalogSetCards,
  parts: SetCardFilterParts,
  placesByKey: SetCardPlacesByKey,
  matchingKeys: Set<string>,
): Promise<string[] | undefined> {
  const { hasCatalogFilters, hasCopyFilters, hasPriceFilter } = parts;
  if (!hasCatalogFilters && !hasCopyFilters && !hasPriceFilter) return undefined;
  const isInPriceRangeByCardId = await loadMatchingCatalogCards(scope, catalogSet, parts);
  return catalogSet.cards
    .filter(({ key, cardId }) => {
      const isInPriceRange = isInPriceRangeByCardId.get(cardId);
      if (isInPriceRange === undefined) return false;
      if (placesByKey.has(key)) return matchingKeys.has(key);
      return !hasCopyFilters && isInPriceRange;
    })
    .map(({ cardId }) => cardId);
}
