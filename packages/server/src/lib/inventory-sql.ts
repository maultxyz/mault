import { sql, type AnyColumn, type SQL } from "drizzle-orm";
import { collectionCards, intakeLots } from "../db/schema";
import { INVENTORY_GROUP_KEY_COLUMNS } from "./constants/card-prices";

export function inventoryCardSql(
  intakeLotIdColumn: SQL | AnyColumn = collectionCards.intakeLotId,
): SQL {
  return sql`(${intakeLotIdColumn} IS NULL OR EXISTS (SELECT 1 FROM ${intakeLots} WHERE ${intakeLots.id} = ${intakeLotIdColumn} AND ${intakeLots.status} = 'accepted'))`;
}

export function businessCardSql(
  collectionIdColumn: SQL | AnyColumn = collectionCards.collectionId,
  locationIdColumn: SQL | AnyColumn = collectionCards.locationId,
): SQL {
  return sql`(NOT EXISTS (SELECT 1 FROM collections private_collection WHERE private_collection.id = ${collectionIdColumn} AND private_collection.is_private)
    AND NOT EXISTS (SELECT 1 FROM storage_locations private_location WHERE private_location.id = ${locationIdColumn} AND private_location.is_private AND private_location.is_deleted = false))`;
}

export function inventoryRowsOfGroupLateralSql(
  orgId: string,
  groupAlias: string,
  rowColumns: SQL = sql`cc.guid`,
): SQL {
  const group = sql.raw(groupAlias);
  const matches = INVENTORY_GROUP_KEY_COLUMNS.filter(
    (column) => column !== "collection_id" && column !== "card_id",
  ).map((column) => sql.raw(`cc.${column} IS NOT DISTINCT FROM ${groupAlias}.${column}`));
  return sql`CROSS JOIN LATERAL (
    SELECT ${rowColumns}
    FROM collection_cards cc
    WHERE cc.collection_id = ${group}.collection_id
      AND cc.card_id = ${group}.card_id
      AND cc.org_id = ${orgId}
      AND ${sql.join(matches, sql` AND `)}
      AND cc.guid IS NOT NULL
      AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
    OFFSET 0
  ) cc`;
}
