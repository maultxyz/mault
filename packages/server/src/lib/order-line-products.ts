import { orderLineProductIdLabel, type OrderLineInput } from "@magic-vault/shared";
import { inArray, sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { cardmarketProducts, tcgplayerProducts } from "../db/schema";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import {
  ORDER_LINE_CARDMARKET_KEY_PREFIX,
  ORDER_LINE_CARD_KEY_SEPARATOR,
  ORDER_LINE_CARD_KEY_TOKEN_BACK_SEPARATOR,
  ORDER_LINE_TCGPLAYER_KEY_PREFIX,
} from "./constants/business";
import { TCGTRACKING_PRODUCT_NUMBER_SUFFIX_PATTERN } from "./constants/tcgtracking";
import type {
  OrderLineOwnedProductRow,
  OrderLineProductMatch,
} from "./interfaces/order-line-candidates";
import { textArraySql } from "./sql-arrays";

function productKeysOf(line: OrderLineInput): string[] {
  return [
    line.tcgplayerProductId ? `${ORDER_LINE_TCGPLAYER_KEY_PREFIX}${line.tcgplayerProductId}` : null,
    line.cardmarketProductId ? `${ORDER_LINE_CARDMARKET_KEY_PREFIX}${line.cardmarketProductId}` : null,
  ].filter((key): key is string => key !== null);
}

function cardKeyOf({ game_key: gameKey, card_id: cardId, stamp }: OrderLineOwnedProductRow): string {
  const cardKey = `${gameKey}${ORDER_LINE_CARD_KEY_SEPARATOR}${cardId}`;
  return stamp ? `${cardKey}${ORDER_LINE_CARD_KEY_TOKEN_BACK_SEPARATOR}${stamp}` : cardKey;
}

function uniqueIds(values: (number | null | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is number => !!value))].map(String);
}

function productIdMatchSql(expression: SQL | undefined, ids: string[]): SQL {
  return expression && ids.length > 0
    ? sql`(${expression})::text = ANY(${textArraySql(ids)})`
    : sql`false`;
}

async function ownedCardsWithProductIds(
  tx: Transaction,
  orgId: string,
  gameKey: string,
  tcgplayerIds: string[],
  cardmarketIds: string[],
): Promise<OrderLineOwnedProductRow[]> {
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  const tcgplayerSql = adapter?.tcgplayer?.productIdSql;
  const cardmarketSql = adapter?.cardmarket?.productIdSql;
  if (!tcgplayerSql && !cardmarketSql) return [];
  const tokenPairingsSql = adapter?.tcgplayer?.tokenPairingsSql;
  const tokenPairingRows = tokenPairingsSql
    ? sql`UNION ALL
    SELECT DISTINCT owned.card_id, owned.stamp, owned.name,
      pairing ->> 'productId' AS tcgplayer_product_id,
      pairing ->> 'cardmarketId' AS cardmarket_product_id
    FROM owned
    CROSS JOIN LATERAL jsonb_array_elements(${tokenPairingsSql}) AS pairing
    WHERE pairing ->> 'back' = owned.stamp
      AND (${productIdMatchSql(sql`pairing ->> 'productId'`, tcgplayerIds)}
        OR ${productIdMatchSql(sql`pairing ->> 'cardmarketId'`, cardmarketIds)})`
    : sql``;
  const result = await tx.execute(sql`
    WITH owned AS (
      SELECT cc.card_id, cc.stamp, cat.name, cat.data
      FROM collection_cards cc
      JOIN collections col ON col.id = cc.collection_id AND col.is_deleted = false
      JOIN games g ON g.id = col.game_id AND g.key = ${gameKey}
      JOIN cards cat ON cat.game_key = ${gameKey}
        AND cat.lang = COALESCE(cc.card_lang, col.lang)
        AND cat.card_id = cc.card_id
      WHERE cc.org_id = ${orgId}
    )
    SELECT DISTINCT owned.card_id, NULL::text AS stamp, owned.name,
      ${tcgplayerSql ? sql`(${tcgplayerSql})::text` : sql`NULL::text`} AS tcgplayer_product_id,
      ${cardmarketSql ? sql`(${cardmarketSql})::text` : sql`NULL::text`} AS cardmarket_product_id
    FROM owned
    WHERE ${productIdMatchSql(tcgplayerSql, tcgplayerIds)}
      OR ${productIdMatchSql(cardmarketSql, cardmarketIds)}
    ${tokenPairingRows}
  `);
  return result.rows as unknown as OrderLineOwnedProductRow[];
}

export async function resolveOrderLineProducts(
  tx: Transaction,
  orgId: string,
  lines: OrderLineInput[],
): Promise<Map<number, OrderLineProductMatch>> {
  const matches = new Map<number, OrderLineProductMatch>();
  const tcgplayerIds = uniqueIds(lines.map((line) => line.tcgplayerProductId));
  const cardmarketIds = uniqueIds(lines.map((line) => line.cardmarketProductId));
  if (tcgplayerIds.length === 0 && cardmarketIds.length === 0) return matches;
  const games = await tx.execute(sql`
    SELECT DISTINCT g.key AS game_key
    FROM collections col
    JOIN games g ON g.id = col.game_id
    WHERE col.org_id = ${orgId} AND col.is_deleted = false
  `);
  const ownedByProductKey = new Map<string, OrderLineOwnedProductRow[]>();
  for (const { game_key: gameKey } of games.rows as { game_key: string }[]) {
    for (const row of await ownedCardsWithProductIds(tx, orgId, gameKey, tcgplayerIds, cardmarketIds)) {
      const owned = { ...row, game_key: gameKey };
      for (const key of [
        row.tcgplayer_product_id ? `${ORDER_LINE_TCGPLAYER_KEY_PREFIX}${row.tcgplayer_product_id}` : null,
        row.cardmarket_product_id ? `${ORDER_LINE_CARDMARKET_KEY_PREFIX}${row.cardmarket_product_id}` : null,
      ]) {
        if (key) ownedByProductKey.set(key, [...(ownedByProductKey.get(key) ?? []), owned]);
      }
    }
  }
  lines.forEach((line, index) => {
    const keys = productKeysOf(line);
    if (keys.length === 0) return;
    const owned = keys.flatMap((key) => ownedByProductKey.get(key) ?? []);
    matches.set(index, {
      cardKeys: [
        ...new Set(owned.map(cardKeyOf)),
      ],
      name: owned[0]?.name ?? null,
    });
  });
  return matches;
}

function productName(name: string): string {
  return name.replace(TCGTRACKING_PRODUCT_NUMBER_SUFFIX_PATTERN, "").trim() || name;
}

export async function loadOrderLineProductNames(
  lines: OrderLineInput[],
): Promise<Map<string, string>> {
  const unnamed = lines.filter((line) => !line.name);
  const tcgplayerIds = uniqueIds(unnamed.map((line) => line.tcgplayerProductId)).map(Number);
  const cardmarketIds = uniqueIds(unnamed.map((line) => line.cardmarketProductId)).map(Number);
  const tcgplayerRows =
    tcgplayerIds.length > 0
      ? await db
          .select({ productId: tcgplayerProducts.productId, name: tcgplayerProducts.name })
          .from(tcgplayerProducts)
          .where(inArray(tcgplayerProducts.productId, tcgplayerIds))
      : [];
  const cardmarketRows =
    cardmarketIds.length > 0
      ? await db
          .select({ productId: cardmarketProducts.productId, name: cardmarketProducts.name })
          .from(cardmarketProducts)
          .where(inArray(cardmarketProducts.productId, cardmarketIds))
      : [];
  return new Map([
    ...tcgplayerRows.map((row) => [`${ORDER_LINE_TCGPLAYER_KEY_PREFIX}${row.productId}`, productName(row.name)] as const),
    ...cardmarketRows.map((row) => [`${ORDER_LINE_CARDMARKET_KEY_PREFIX}${row.productId}`, productName(row.name)] as const),
  ]);
}

export function withOrderLineNames<T extends OrderLineInput>(
  lines: T[],
  productNames: ReadonlyMap<string, string>,
): T[] {
  return lines.map((line) => {
    if (line.name) return line;
    const name =
      productKeysOf(line).map((key) => productNames.get(key)).find(Boolean) ??
      orderLineProductIdLabel(line);
    return { ...line, name };
  });
}
