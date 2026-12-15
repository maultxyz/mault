import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import type { DeletedSoldCardRow } from "./interfaces/business";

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
      cc.card_name AS name,
      cc.card_set AS set_code,
      cc.card_collector_number AS collector_number,
      cc.is_foil, cc.condition, cc.acquisition_cost, cc.intake_lot_id,
      cc.acquisition_currency, cc.captured_image_key AS image_key,
      cc.captured_back_image_key AS back_image_key,
      col.guid::text AS collection_guid, col.name AS collection_name
  `);
  return result.rows as unknown as DeletedSoldCardRow[];
}
