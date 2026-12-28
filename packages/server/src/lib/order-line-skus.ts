import { toCardCondition, type GroupedEntry, type OrderLineInput } from "@magic-vault/shared";
import { and, inArray, or, sql } from "drizzle-orm";
import { singleStatementDb, type Transaction } from "../db";
import { tcgplayerSkus } from "../db/schema";
import { normalizeCatalogCard } from "./card-catalog";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import { JOINED_COLLECTION_CARD_LANGUAGE_SQL } from "./constants/collections";
import { ORDER_LINE_CARD_KEY_SEPARATOR } from "./constants/business";
import { TCGPLAYER_SKU_CONDITION_COLUMNS } from "./constants/tcgtracking";
import { businessCardSql } from "./inventory-sql";
import type { OrderLineSkuCardRow, OrderLineSkuCopyRow } from "./interfaces/order-line-candidates";
import type { TcgplayerSkuRow } from "./interfaces/tcgplayer-skus";
import { textArraySql } from "./sql-arrays";
import { entrySkuId } from "./tcgplayer-skus";

function skuIdsOf(row: TcgplayerSkuRow): number[] {
  return Object.values(TCGPLAYER_SKU_CONDITION_COLUMNS).flatMap((column) => row[column] ?? []);
}

async function loadProductSkuRows(categoryIds: number[], skuIds: number[]): Promise<TcgplayerSkuRow[]> {
  const requested = await singleStatementDb
    .selectDistinct({ productId: tcgplayerSkus.productId })
    .from(tcgplayerSkus)
    .where(
      and(
        inArray(tcgplayerSkus.categoryId, categoryIds),
        or(
          ...Object.values(TCGPLAYER_SKU_CONDITION_COLUMNS).map((column) =>
            inArray(tcgplayerSkus[column], skuIds),
          ),
        ),
      ),
    );
  if (requested.length === 0) return [];
  return singleStatementDb
    .select()
    .from(tcgplayerSkus)
    .where(inArray(tcgplayerSkus.productId, requested.map(({ productId }) => productId)));
}

async function ownedCardsOfProducts(
  tx: Transaction,
  orgId: string,
  gameKey: string,
  productIds: number[],
): Promise<OrderLineSkuCardRow[]> {
  const pricing = ADAPTERS_BY_GAME_KEY[gameKey]?.tcgplayer;
  if (!pricing?.productIdSql) return [];
  const ids = textArraySql(productIds.map(String));
  const isSeparateProduct = pricing.separateProductIdsSql
    ? sql`OR EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(${pricing.separateProductIdsSql}) AS separate(product_id)
        WHERE separate.product_id = ANY(${ids})
      )`
    : sql``;
  const result = await tx.execute(sql`
    WITH owned AS MATERIALIZED (
      SELECT DISTINCT cc.card_id, COALESCE(cc.card_lang, col.lang) AS lang
      FROM collection_cards cc
      JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
      JOIN games g ON g.id = col.game_id AND g.key = ${gameKey}
      WHERE cc.org_id = ${orgId} AND col.org_id = ${orgId}
    ), owned_cards AS (
      SELECT cat.card_id, cat.lang, cat.data
      FROM owned
      JOIN cards cat ON cat.game_key = ${gameKey}
        AND cat.lang = owned.lang
        AND cat.card_id = owned.card_id
    )
    SELECT card_id, lang, data
    FROM owned_cards
    WHERE (${pricing.productIdSql})::text = ANY(${ids})
      ${isSeparateProduct}
  `);
  return result.rows as unknown as OrderLineSkuCardRow[];
}

async function availableCopiesOfCards(
  tx: Transaction,
  orgId: string,
  gameKey: string,
  cardIds: string[],
): Promise<OrderLineSkuCopyRow[]> {
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id, cc.card_id, COALESCE(cc.card_lang, col.lang) AS lang,
      cc.condition, ${JOINED_COLLECTION_CARD_LANGUAGE_SQL} AS language,
      cc.is_foil, cc.foil_type, cc.stamp
    FROM collection_cards cc
    JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
    JOIN games g ON g.id = col.game_id AND g.key = ${gameKey}
    LEFT JOIN intake_lots il ON il.id = cc.intake_lot_id
    LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
    WHERE cc.org_id = ${orgId} AND col.org_id = ${orgId}
      AND cc.guid IS NOT NULL
      AND cc.card_id = ANY(${textArraySql(cardIds)})
      AND (il.id IS NULL OR il.status = 'accepted')
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
    ORDER BY (sl.id IS NULL), sl.name, cc.location_position, cc.id
  `);
  return result.rows as unknown as OrderLineSkuCopyRow[];
}

export async function resolveOrderLineSkus(
  tx: Transaction,
  orgId: string,
  lines: OrderLineInput[],
): Promise<Map<number, string[]>> {
  const scanIdsByLineIndex = new Map<number, string[]>();
  const requestedSkuIds = new Set(lines.flatMap((line) => line.tcgplayerSkuId ?? []));
  if (requestedSkuIds.size === 0) return scanIdsByLineIndex;
  const games = await tx.execute(sql`
    SELECT DISTINCT g.key AS game_key
    FROM collections col
    JOIN games g ON g.id = col.game_id
    WHERE col.org_id = ${orgId} AND col.is_deleted = false
  `);
  const pricedGames = (games.rows as { game_key: string }[]).flatMap(({ game_key: gameKey }) => {
    const pricing = ADAPTERS_BY_GAME_KEY[gameKey]?.tcgplayer;
    return pricing ? [{ gameKey, pricing }] : [];
  });
  if (pricedGames.length === 0) return scanIdsByLineIndex;
  const skuRows = await loadProductSkuRows(
    [...new Set(pricedGames.map(({ pricing }) => pricing.categoryId))],
    [...requestedSkuIds],
  );
  const knownSkuIds = new Set(skuRows.flatMap(skuIdsOf));
  const scanIdsBySkuId = new Map<number, string[]>();
  for (const { gameKey, pricing } of pricedGames) {
    const gameSkuRows = skuRows.filter(({ categoryId }) => categoryId === pricing.categoryId);
    const productIds = [
      ...new Set(
        gameSkuRows
          .filter((row) => skuIdsOf(row).some((skuId) => requestedSkuIds.has(skuId)))
          .map(({ productId }) => productId),
      ),
    ];
    if (productIds.length === 0) continue;
    const cardRows = await ownedCardsOfProducts(tx, orgId, gameKey, productIds);
    if (cardRows.length === 0) continue;
    const cardKeyOf = ({ lang, card_id: cardId }: { lang: string; card_id: string }) =>
      `${lang}${ORDER_LINE_CARD_KEY_SEPARATOR}${cardId}`;
    const cards = new Map(
      cardRows.map((row) => [cardKeyOf(row), normalizeCatalogCard(gameKey, row.lang, row.card_id, row.data)]),
    );
    const copies = await availableCopiesOfCards(tx, orgId, gameKey, [...new Set(cardRows.map((row) => row.card_id))]);
    for (const copy of copies) {
      const card = cards.get(cardKeyOf(copy));
      if (!card) continue;
      const entry: GroupedEntry = {
        card: { ...card, distance: 0, confidence: 1 },
        quantity: 1,
        isFoil: !!copy.is_foil,
        foilType: copy.foil_type ?? undefined,
        stamp: copy.stamp ?? undefined,
        condition: toCardCondition(copy.condition),
        language: copy.language,
      };
      const skuId = entrySkuId(pricing, entry, gameSkuRows);
      if (skuId === null || !requestedSkuIds.has(skuId)) continue;
      scanIdsBySkuId.set(skuId, [...(scanIdsBySkuId.get(skuId) ?? []), copy.scan_id]);
    }
  }
  lines.forEach((line, index) => {
    if (line.tcgplayerSkuId && knownSkuIds.has(line.tcgplayerSkuId)) {
      scanIdsByLineIndex.set(index, scanIdsBySkuId.get(line.tcgplayerSkuId) ?? []);
    }
  });
  return scanIdsByLineIndex;
}
