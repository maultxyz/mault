import { sql } from "drizzle-orm";
import { db } from "../../../db";
import { TCGTRACKING_FALLBACK_ID_PREFIX } from "../../constants/tcgtracking";
import type { FabStoredPrintingIds } from "../../interfaces/fleshcube";
import { textArraySql } from "../../sql-arrays";
import { fabProductFinishKey, fabTcgplayerSubType } from "./stored-printing-keys";

export async function loadFabStoredPrintings(
  onlyPrintingIds?: string[],
): Promise<FabStoredPrintingIds> {
  const result = await db.execute<{
    card_id: string;
    card_unique_id: string | null;
    edition: string | null;
    foiling: string | null;
    product_id: string | null;
  }>(sql`
    SELECT
      c.card_id,
      c.data->>'uniqueId' AS card_unique_id,
      own_printing->>'edition' AS edition,
      own_printing->>'foiling' AS foiling,
      coalesce(nullif(own_printing->>'tcgplayerProductId', ''), c.data->>'tcgtrackingProductId') AS product_id
    FROM cards c
    CROSS JOIN LATERAL jsonb_array_elements(c.data->'cardPrintings') AS own_printing
    WHERE c.game_key = 'fab'
      AND c.lang = 'en'
      AND c.card_id NOT LIKE ${`${TCGTRACKING_FALLBACK_ID_PREFIX}%`}
      AND own_printing->>'uniqueId' = c.card_id
      ${onlyPrintingIds ? sql`AND c.card_id = ANY(${textArraySql(onlyPrintingIds)})` : sql``}
  `);
  const ids: FabStoredPrintingIds = {
    byProductFinish: new Map(),
    productIdByPrintingId: new Map(),
  };
  for (const row of result.rows) {
    const productId = Number(row.product_id);
    if (!Number.isInteger(productId) || productId <= 0) continue;
    const edition = row.edition ?? "";
    const foiling = row.foiling ?? "";
    ids.productIdByPrintingId.set(row.card_id, productId);
    const key = fabProductFinishKey(productId, fabTcgplayerSubType(edition, foiling));
    if (ids.byProductFinish.has(key)) continue;
    ids.byProductFinish.set(key, {
      printingId: row.card_id,
      cardUniqueId: row.card_unique_id ?? "",
      edition,
      foiling,
    });
  }
  return ids;
}
