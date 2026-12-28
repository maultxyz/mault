import { isSaleChannel, type SaleChannel } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import type { cardSales } from "../db/schema";
import { JOINED_COLLECTION_CARD_LANGUAGE_SQL } from "./constants/collections";
import type { DeletedSoldCardRow, SoldCardRow } from "./interfaces/business";

export async function deleteSoldCards(
  tx: Transaction,
  orgId: string,
  cardFilter: SQL,
): Promise<DeletedSoldCardRow[]> {
  const result = await tx.execute(sql`
    DELETE FROM collection_cards cc
    USING collections col
    WHERE col.id = cc.collection_id
      AND cc.org_id = ${orgId}
      AND ${cardFilter}
    RETURNING cc.id AS row_id, cc.guid::text AS scan_id, cc.card_id,
      (SELECT g.key FROM games g WHERE g.id = col.game_id) AS game_key,
      coalesce(cc.card_lang, col.lang) AS lang,
      ${JOINED_COLLECTION_CARD_LANGUAGE_SQL} AS language,
      cc.card_name AS name,
      cc.card_set AS set_code,
      cc.card_collector_number AS collector_number,
      cc.is_foil, cc.condition, cc.cardmarket_condition, cc.acquisition_cost, cc.intake_lot_id,
      cc.acquisition_currency, cc.captured_image_key AS image_key,
      cc.captured_back_image_key AS back_image_key,
      col.guid::text AS collection_guid, col.name AS collection_name
  `);
  return result.rows as unknown as DeletedSoldCardRow[];
}

export function soldCardSaleValues(
  card: SoldCardRow,
): Pick<
  typeof cardSales.$inferInsert,
  | "scanId"
  | "cardId"
  | "gameKey"
  | "lang"
  | "language"
  | "cardName"
  | "setCode"
  | "collectorNumber"
  | "isFoil"
  | "condition"
  | "cardmarketCondition"
  | "intakeLotId"
  | "collectionName"
> {
  return {
    scanId: card.scan_id,
    cardId: card.card_id,
    gameKey: card.game_key,
    lang: card.lang,
    language: card.language,
    cardName: card.name,
    setCode: card.set_code,
    collectorNumber: card.collector_number,
    isFoil: card.is_foil,
    condition: card.condition,
    cardmarketCondition: card.cardmarket_condition ?? null,
    intakeLotId: card.intake_lot_id,
    collectionName: card.collection_name,
  };
}

export function saleChannelOf(row: { sold_through: string | null; order_id: number | null }): SaleChannel {
  if (isSaleChannel(row.sold_through)) return row.sold_through;
  return row.order_id === null ? "reservation" : "pick";
}
