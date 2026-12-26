import {
  toCardCondition,
  type InPersonTradeGivenCopiesRequest,
  type InPersonTradeGivenCopy,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardCatalogJoinSql } from "./card-catalog-sql";
import { notHeldByCardReservationsSql } from "./card-reservation-sql";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import { IN_PERSON_TRADE_GIVEN_COPIES_MAX } from "./constants/trade-offers";
import type { InPersonTradeGivenCopyRow } from "./interfaces/in-person-trades";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { notHeldForPickingSql } from "./order-reservations";
import { uuidArraySql } from "./sql-arrays";

async function selectGivenCopies(
  tx: Transaction,
  orgId: string,
  request: InPersonTradeGivenCopiesRequest,
  cardMatch: SQL,
  isSamePrinting: boolean,
): Promise<InPersonTradeGivenCopy[]> {
  const result = await tx.execute(sql`
    WITH available AS (
      SELECT
        cc.*,
        col.guid AS collection_guid,
        col.name AS collection_name,
        col.lang AS collection_lang,
        g.key AS game_key,
        row_number() OVER same_copies AS copy_rank,
        count(*) OVER (PARTITION BY cc.collection_id, cc.location_id, cc.card_id, cc.card_lang,
          cc.condition, cc.is_foil, cc.foil_type, cc.stamp, cc.language)::int AS copy_count
      FROM collection_cards cc
      JOIN collections col ON col.id = cc.collection_id AND col.org_id = ${orgId} AND col.is_deleted = false
      JOIN games g ON g.id = col.game_id AND g.key = ${request.gameKey}
      WHERE cc.org_id = ${orgId}
        AND ${cardMatch}
        AND NOT (cc.guid = ANY(${uuidArraySql(request.excludedScanIds)}))
        AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
        AND ${notHeldForPickingSql(orgId, sql`cc.guid`)}
        AND ${notHeldByCardReservationsSql(orgId, sql`cc.id`)}
      WINDOW same_copies AS (PARTITION BY cc.collection_id, cc.location_id, cc.card_id, cc.card_lang,
        cc.condition, cc.is_foil, cc.foil_type, cc.stamp, cc.language ORDER BY cc.scanned_at DESC, cc.id)
    )
    SELECT
      cc.guid::text AS scan_id,
      cc.collection_guid::text AS collection_guid,
      cc.collection_name,
      cc.card_name,
      cc.card_set AS set_code,
      COALESCE(cat.set_name, cc.card_set_name) AS set_name,
      cc.card_collector_number AS collector_number,
      COALESCE(cat.image_small, cc.card_image_small) AS image_url,
      cc.is_foil,
      cc.foil_type,
      cc.stamp,
      cc.condition,
      cc.language,
      cc.copy_count,
      sl.guid::text AS location_guid,
      sl.name AS location_name,
      CASE WHEN sl.id IS NULL THEN NULL ELSE cc.location_position END AS location_position,
      sl.batch_size AS location_batch_size,
      CASE WHEN cc.location_id IS NULL AND cc.bin_emptied_at IS NULL THEN cc.bin_number END AS bin_number
    FROM available cc
    LEFT JOIN storage_locations sl ON sl.id = cc.location_id AND sl.is_deleted = false
    ${cardCatalogJoinSql({ gameKey: sql`cc.game_key`, lang: sql`cc.collection_lang` }, CC_ALIAS_SQL_COLUMNS)}
    WHERE cc.copy_rank = 1
    ORDER BY cc.scanned_at DESC, cc.id
    LIMIT ${IN_PERSON_TRADE_GIVEN_COPIES_MAX}
  `);
  return (result.rows as unknown as InPersonTradeGivenCopyRow[]).map((row) => ({
    scanId: row.scan_id,
    collectionGuid: row.collection_guid,
    collectionName: row.collection_name,
    cardName: row.card_name ?? "",
    setCode: row.set_code,
    setName: row.set_name,
    collectorNumber: row.collector_number,
    imageUrl: row.image_url,
    isFoil: row.is_foil,
    locationGuid: row.location_guid,
    locationName: row.location_name,
    locationPosition: row.location_position,
    locationBatchSize: row.location_batch_size,
    binNumber: row.bin_number,
    condition: toCardCondition(row.condition),
    foilType: row.foil_type,
    stamp: row.stamp,
    language: row.language,
    isSamePrinting,
    copyCount: row.copy_count,
  }));
}

export async function findInPersonTradeGivenCopies(
  tx: Transaction,
  orgId: string,
  request: InPersonTradeGivenCopiesRequest,
): Promise<InPersonTradeGivenCopy[]> {
  const samePrinting = await selectGivenCopies(tx, orgId, request, sql`cc.card_id = ${request.cardId}`, true);
  if (samePrinting.length > 0) return samePrinting;
  return selectGivenCopies(
    tx,
    orgId,
    request,
    sql`lower(cc.card_name) = lower(${request.cardName}::text)`,
    false,
  );
}
