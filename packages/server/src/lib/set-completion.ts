import {
  copiesPerCardFor,
  filterSetCards,
  filterSetCompletions,
  playsetSizeOf,
  SET_PREVIEW_IMAGES_MAX,
  setCardKey,
  setCardStats,
  setCompletionTotals,
  type SetCardFacets,
  type SetCardPlace,
  type SetCardsPage,
  type SetCompletionCardQuery,
  type SetCompletionListQuery,
  type SetCompletionPage,
  type SetCompletionSummary,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { catalogCacheKey, createCatalogSearchCache, loadBatchThroughCache } from "./card-search/catalog-read-cache";
import { CARD_SETS_CACHE_TTL_MS } from "./constants/card-search";
import { SET_CATALOG_SIZES_CACHE_MAX_ENTRIES, SET_PREVIEW_IMAGES_CACHE_MAX_ENTRIES } from "./constants/set-completion";
import type { CatalogSetCard, CatalogSetCards, SetCardPlacesByKey, SetCompletionScope } from "./interfaces/set-completion";
import type { PageParams } from "./interfaces/paging";
import { createKeyedCache } from "./keyed-cache";
import { resolvePageWindow } from "./paging";
import { pgTextArray } from "./sql-arrays";

const catalogSetSizesCache = createKeyedCache<SetCompletionSummary[]>(
  "catalog.setCompletionSizes",
  CARD_SETS_CACHE_TTL_MS,
  SET_CATALOG_SIZES_CACHE_MAX_ENTRIES,
);
const setPreviewImagesCache = createKeyedCache<string[] | null>(
  "catalog.setPreviewImages",
  CARD_SETS_CACHE_TTL_MS,
  SET_PREVIEW_IMAGES_CACHE_MAX_ENTRIES,
);
const catalogSetCardsCache = createCatalogSearchCache<CatalogSetCards | null>("catalog.setCompletionCards");

export function setCardKeySql(alias: string): SQL {
  const card = sql.raw(alias);
  const setCode = sql`lower(btrim(${card}.set_code))`;
  const printedNumber = sql`lower(btrim(coalesce(${card}.collector_number, '')))`;
  const number = sql`regexp_replace(rtrim(${printedNumber}, '★'), '^0+(?=.)', '')`;
  const idWithoutVariant = sql`split_part(lower(btrim(${card}.card_id)), '_', 1)`;
  const originalSet = sql`left(${idWithoutVariant}, greatest(length(${idWithoutVariant}) - length(${printedNumber}) - 1, 0))`;
  return sql`(CASE
    WHEN ${printedNumber} = '' THEN ${setCode} || '|name:' || lower(btrim(${card}.name))
    WHEN right(${idWithoutVariant}, length(${printedNumber}) + 1) = '-' || ${printedNumber}
      AND ${originalSet} NOT IN ('', ${setCode})
      THEN ${setCode} || '|' || ${originalSet} || '-' || ${number}
    ELSE ${setCode} || '|' || ${number}
  END)`;
}

function isListedCatalogCardSql(alias: string): SQL {
  const card = sql.raw(alias);
  return sql`${card}.data IS NOT NULL AND ${card}.is_excluded_from_matching IS NOT TRUE`;
}

function loadCatalogSetSizes(gameKey: string, lang: string): Promise<SetCompletionSummary[]> {
  return catalogSetSizesCache.get(catalogCacheKey([gameKey, lang]), async () => {
    const result = await db.execute<{ code: string; name: string | null; card_count: number }>(sql`
      SELECT min(c.set_code) AS code, max(c.set_name) AS name,
        count(DISTINCT ${setCardKeySql("c")})::int AS card_count
      FROM cards c
      WHERE c.game_key = ${gameKey} AND c.lang = ${lang} AND btrim(c.set_code) <> ''
        AND ${isListedCatalogCardSql("c")}
      GROUP BY lower(btrim(c.set_code))
    `);
    return result.rows.map((row) => ({
      code: row.code,
      name: row.name || row.code.toUpperCase(),
      cardCount: row.card_count,
      ownedCount: 0,
    }));
  });
}

export function ownedCardsSql(
  { collectionId, includesAllCollections, orgId, gameKey }: SetCompletionScope,
  joins: SQL = sql``,
): SQL {
  const collectionFilter = includesAllCollections
    ? sql`(col.sorts_by_game OR col.game_id = (SELECT g.id FROM games g WHERE g.key = ${gameKey}))`
    : sql`cc.collection_id = ${collectionId}`;
  return sql`
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND NOT col.is_deleted
    ${joins}
    WHERE cc.org_id = ${orgId} AND ${collectionFilter}
  `;
}

export async function loadOwnedCountsBySet(
  tx: Transaction,
  scope: SetCompletionScope,
  copiesPerCard: number,
): Promise<Map<string, number>> {
  const result = await tx.execute<{ set_key: string; owned_count: number }>(sql`
    WITH owned AS MATERIALIZED (
      SELECT cc.card_id, coalesce(cc.card_lang, col.lang) AS lang, count(*) AS copies
      ${ownedCardsSql(scope)}
      GROUP BY 1, 2
    ), owned_set_cards AS (
      SELECT lower(btrim(c.set_code)) AS set_key, ${setCardKeySql("c")} AS card_key, sum(owned.copies) AS copies
      FROM owned
      JOIN cards c ON c.game_key = ${scope.gameKey} AND c.lang = owned.lang AND c.card_id = owned.card_id
      GROUP BY 1, 2
    )
    SELECT set_key, sum(least(copies, ${copiesPerCard}::int))::int AS owned_count
    FROM owned_set_cards
    GROUP BY 1
  `);
  return new Map(result.rows.map((row) => [row.set_key, row.owned_count]));
}

export async function listSetCompletions(
  gameKey: string,
  lang: string,
  ownedCountBySet: Map<string, number>,
  copiesPerCard: number,
): Promise<SetCompletionSummary[]> {
  const sizes = await loadCatalogSetSizes(gameKey, lang);
  return sizes.map((set) => {
    const cardCount = set.cardCount * copiesPerCard;
    const ownedCount = Math.min(ownedCountBySet.get(set.code.trim().toLowerCase()) ?? 0, cardCount);
    return { ...set, cardCount, ownedCount };
  });
}

export function loadSetPreviewImages(
  gameKey: string,
  lang: string,
  setCodes: string[],
): Promise<Map<string, string[]>> {
  return loadBatchThroughCache(
    setPreviewImagesCache,
    (setCode) => catalogCacheKey([gameKey, lang, setCode]),
    setCodes,
    async (missingSetCodes) => {
      const result = await db.execute<{ set_code: string; images: string[] }>(sql`
        SELECT wanted.set_code, coalesce(preview.images, '{}') AS images
        FROM unnest(${pgTextArray(missingSetCodes)}::text[]) AS wanted(set_code)
        CROSS JOIN LATERAL (
          SELECT array_agg(best.image_small) AS images
          FROM (
            SELECT c.image_small
            FROM cards c
            LEFT JOIN card_prices cp ON cp.game_key = c.game_key AND cp.lang = c.lang AND cp.card_id = c.card_id
            WHERE c.game_key = ${gameKey} AND c.lang = ${lang}
              AND lower(c.set_code) = lower(btrim(wanted.set_code))
              AND c.image_small IS NOT NULL AND ${isListedCatalogCardSql("c")}
            ORDER BY coalesce(cp.price, cp.price_foil, cp.price_eur, cp.price_eur_foil) DESC NULLS LAST, c.card_id
            LIMIT ${SET_PREVIEW_IMAGES_MAX}
          ) best
        ) preview
      `);
      return new Map(result.rows.map((row) => [row.set_code, row.images]));
    },
  );
}

export async function setCompletionPage(
  sets: SetCompletionSummary[],
  query: SetCompletionListQuery,
  pageParams: PageParams,
  gameKey: string,
  loadPreviewImages: (setCodes: string[]) => Promise<Map<string, string[]>>,
): Promise<SetCompletionPage> {
  const matching = filterSetCompletions(sets, query);
  const { total, page, pageSize, offset } = resolvePageWindow(
    pageParams,
    matching.map(({ code }) => code),
  );
  const shown = matching.slice(offset, offset + pageSize);
  const previewImages = await loadPreviewImages(shown.map(({ code }) => code));
  return {
    items: shown.map((set) => ({ ...set, previewImages: previewImages.get(set.code) ?? [] })),
    total,
    page,
    pageSize,
    totals: setCompletionTotals(sets),
    playsetSize: playsetSizeOf(gameKey),
  };
}

export function loadCatalogSetCards(
  gameKey: string,
  lang: string,
  setCode: string,
): Promise<CatalogSetCards | null> {
  const wantedSet = setCode.trim().toLowerCase();
  return catalogSetCardsCache.get(catalogCacheKey([gameKey, lang, wantedSet]), async () => {
    const result = await db.execute<{
      card_id: string;
      name: string;
      set_code: string;
      set_name: string | null;
      collector_number: string | null;
      rarity: string | null;
      image_small: string | null;
      color_identity: string[] | null;
    }>(sql`
      SELECT c.card_id, c.name, c.set_code, c.set_name, c.collector_number, c.rarity, c.image_small, c.color_identity
      FROM cards c
      WHERE c.game_key = ${gameKey} AND c.lang = ${lang} AND lower(c.set_code) = ${wantedSet}
        AND ${isListedCatalogCardSql("c")}
      ORDER BY coalesce(c.is_rare_printing, false), length(c.collector_number), length(c.card_id), c.card_id
    `);
    if (result.rows.length === 0) return null;
    const cardsByKey = new Map<string, CatalogSetCard>();
    for (const row of result.rows) {
      const key = setCardKey({
        id: row.card_id,
        set: row.set_code,
        collectorNumber: row.collector_number,
        name: row.name,
      });
      if (!key || cardsByKey.has(key)) continue;
      cardsByKey.set(key, {
        key,
        cardId: row.card_id,
        name: row.name,
        collectorNumber: row.collector_number ?? "",
        rarity: row.rarity ?? "",
        imageSmall: row.image_small,
        colorIdentity: row.color_identity ?? [],
      });
    }
    const [first] = result.rows;
    return {
      code: first.set_code,
      name: first.set_name || first.set_code.toUpperCase(),
      cards: [...cardsByKey.values()],
    };
  });
}

export async function loadOwnedSetCardPlaces(
  tx: Transaction,
  scope: SetCompletionScope,
  setCode: string,
): Promise<SetCardPlacesByKey> {
  const result = await tx.execute<{
    card_key: string;
    kind: SetCardPlace["kind"];
    guid: string;
    name: string;
    copies: number;
  }>(sql`
    WITH owned AS MATERIALIZED (
      SELECT cc.card_id, coalesce(cc.card_lang, col.lang) AS lang, cc.collection_id, cc.location_id,
        count(*)::int AS copies
      ${ownedCardsSql(scope)}
      GROUP BY 1, 2, 3, 4
    )
    SELECT ${setCardKeySql("c")} AS card_key,
      CASE WHEN sl.id IS NULL THEN 'collection' ELSE 'storage' END AS kind,
      coalesce(sl.guid, col.guid) AS guid, coalesce(sl.name, col.name) AS name,
      sum(owned.copies)::int AS copies
    FROM owned
    JOIN cards c ON c.game_key = ${scope.gameKey} AND c.lang = owned.lang AND c.card_id = owned.card_id
    JOIN collections col ON col.id = owned.collection_id
    LEFT JOIN storage_locations sl ON sl.id = owned.location_id AND NOT sl.is_deleted
    WHERE lower(c.set_code) = ${setCode.trim().toLowerCase()}
    GROUP BY 1, 2, 3, 4
    ORDER BY copies DESC, name
  `);
  const placesByKey: SetCardPlacesByKey = new Map();
  for (const { card_key, ...place } of result.rows) {
    const places = placesByKey.get(card_key);
    if (places) places.push(place);
    else placesByKey.set(card_key, [place]);
  }
  return placesByKey;
}

export function setCardsPage(
  { code, name, cards: catalogCards }: CatalogSetCards,
  placesByKey: SetCardPlacesByKey,
  facets: SetCardFacets,
  marketPriceByCardId: ReadonlyMap<string, number | null>,
  query: SetCompletionCardQuery,
  pageParams: PageParams,
  gameKey: string,
  matchingCardIds?: string[],
): SetCardsPage {
  const cards = catalogCards.map(({ key, colorIdentity: _colorIdentity, ...card }) => {
    const places = placesByKey.get(key) ?? [];
    const marketPrice = marketPriceByCardId.get(card.cardId) ?? null;
    return { ...card, marketPrice, places, copies: places.reduce((total, { copies }) => total + copies, 0) };
  });
  const copiesPerCard = copiesPerCardFor(query.goal, gameKey);
  const matching = filterSetCards(cards, query, copiesPerCard, matchingCardIds);
  const { total, page, pageSize, offset } = resolvePageWindow(
    pageParams,
    matching.map(({ cardId }) => cardId),
  );
  return {
    code,
    name,
    facets,
    stats: setCardStats(cards, copiesPerCard),
    playsetSize: playsetSizeOf(gameKey),
    items: matching.slice(offset, offset + pageSize),
    total,
    page,
    pageSize,
  };
}
