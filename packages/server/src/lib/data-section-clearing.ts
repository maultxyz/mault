import type { DataSectionKey } from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { db } from "../db";
import {
  auditLog,
  cardPriceHistory,
  collectionCards,
  platformFoilLabels,
  platformMatchValidations,
  scanStats,
  unmatchedCards,
} from "../db/schema";
import { AUDIT_ACTIONS_READ_BY_OTHER_FEATURES } from "./constants/audit";
import { DATA_SECTION_CLEARING_BATCH_SIZE } from "./constants/data-sections";
import { deleteObjectsAndWait } from "./object-storage";
import { purgeAllDeletedItemsNow } from "./permanent-deletes";
import { foilMapKeysOf } from "./scan-images";

const sectionsBeingCleared = new Set<DataSectionKey>();

const scanImageTables = [collectionCards, unmatchedCards] as const;

async function keysStillUsedElsewhere(keys: string[]): Promise<Set<string>> {
  if (keys.length === 0) return new Set();
  const keyList = sql.join(
    keys.map((key) => sql`${key}`),
    sql`, `,
  );
  const result = await db.execute<{ key: string }>(sql`
    SELECT ${platformFoilLabels.capturedImageKey} AS key FROM ${platformFoilLabels}
    WHERE ${platformFoilLabels.capturedImageKey} IN (${keyList})
    UNION
    SELECT ${platformMatchValidations.capturedImageKey} AS key FROM ${platformMatchValidations}
    WHERE ${platformMatchValidations.capturedImageKey} IN (${keyList})
  `);
  return new Set(result.rows.map((row) => row.key));
}

async function clearScanPhotos(): Promise<void> {
  for (const table of scanImageTables) {
    for (;;) {
      const cleared = await db.execute<{ front_key: string | null; back_key: string | null }>(sql`
        WITH batch AS (
          SELECT ${table.id} AS id,
            ${table.capturedImageKey} AS front_key,
            ${table.capturedBackImageKey} AS back_key
          FROM ${table}
          WHERE ${table.capturedImageKey} IS NOT NULL
            OR ${table.capturedImageDataUrl} IS NOT NULL
            OR ${table.capturedBackImageKey} IS NOT NULL
            OR ${table.capturedBackImageDataUrl} IS NOT NULL
          LIMIT ${DATA_SECTION_CLEARING_BATCH_SIZE}
        )
        UPDATE ${table}
        SET captured_image_key = NULL,
          captured_image_data_url = NULL,
          captured_back_image_key = NULL,
          captured_back_image_data_url = NULL
        FROM batch
        WHERE ${table.id} = batch.id
        RETURNING batch.front_key, batch.back_key
      `);
      if (cleared.rows.length === 0) break;
      const keys = cleared.rows
        .flatMap((row) => [row.front_key, row.back_key])
        .filter((key): key is string => !!key);
      const usedElsewhere = await keysStillUsedElsewhere(keys);
      await deleteObjectsAndWait([
        ...keys.filter((key) => !usedElsewhere.has(key)),
        ...foilMapKeysOf(keys),
      ]);
    }
  }
}

async function clearColumnInBatches(
  table: typeof collectionCards | typeof unmatchedCards,
  stillSet: SQL,
  clear: SQL,
): Promise<void> {
  for (;;) {
    const cleared = await db.execute(sql`
      WITH batch AS (
        SELECT ${table.id} AS id FROM ${table}
        WHERE ${stillSet}
        LIMIT ${DATA_SECTION_CLEARING_BATCH_SIZE}
      )
      UPDATE ${table} SET ${clear}
      FROM batch
      WHERE ${table.id} = batch.id
      RETURNING batch.id
    `);
    if (cleared.rows.length === 0) break;
  }
}

async function clearScanDiagnostics(): Promise<void> {
  for (const table of scanImageTables) {
    await clearColumnInBatches(table, sql`${table.diagnostics} IS NOT NULL`, sql`diagnostics = NULL`);
  }
}

async function clearChangeHistory(): Promise<void> {
  const keptActions = sql.join(
    AUDIT_ACTIONS_READ_BY_OTHER_FEATURES.map((action) => sql`${action}`),
    sql`, `,
  );
  for (;;) {
    const deleted = await db.execute(sql`
      DELETE FROM ${auditLog}
      WHERE ${auditLog.id} IN (
        SELECT ${auditLog.id} FROM ${auditLog}
        WHERE ${auditLog.action} NOT IN (${keptActions})
        LIMIT ${DATA_SECTION_CLEARING_BATCH_SIZE}
      )
      RETURNING ${auditLog.id}
    `);
    if (deleted.rows.length === 0) break;
  }
}

async function clearMatchValidations(): Promise<void> {
  for (;;) {
    const deleted = await db.execute<{ scan_id: string; captured_image_key: string | null }>(sql`
      DELETE FROM ${platformMatchValidations}
      WHERE ${platformMatchValidations.id} IN (
        SELECT ${platformMatchValidations.id} FROM ${platformMatchValidations}
        LIMIT ${DATA_SECTION_CLEARING_BATCH_SIZE}
      )
      RETURNING scan_id::text AS scan_id, captured_image_key
    `);
    if (deleted.rows.length === 0) break;
    const imageKeysByScanId = new Map(
      deleted.rows.flatMap((row) =>
        row.captured_image_key ? [[row.scan_id, row.captured_image_key] as const] : [],
      ),
    );
    if (imageKeysByScanId.size === 0) continue;
    const scanIdList = sql.join(
      [...imageKeysByScanId.keys()].map((scanId) => sql`${scanId}::uuid`),
      sql`, `,
    );
    const keptByScans = await db.execute<{ key: string }>(sql`
      SELECT ${collectionCards.capturedImageKey} AS key FROM ${collectionCards}
      WHERE ${collectionCards.guid} IN (${scanIdList}) AND ${collectionCards.capturedImageKey} IS NOT NULL
      UNION
      SELECT ${platformMatchValidations.capturedImageKey} AS key FROM ${platformMatchValidations}
      WHERE ${platformMatchValidations.scanId} IN (${scanIdList})
        AND ${platformMatchValidations.capturedImageKey} IS NOT NULL
    `);
    const keptKeys = new Set(keptByScans.rows.map((row) => row.key));
    const unusedKeys = [...new Set(imageKeysByScanId.values())].filter((key) => !keptKeys.has(key));
    const usedElsewhere = await keysStillUsedElsewhere(unusedKeys);
    await deleteObjectsAndWait(unusedKeys.filter((key) => !usedElsewhere.has(key)));
  }
}

const clearSection: Record<DataSectionKey, () => Promise<void>> = {
  scanPhotos: clearScanPhotos,
  scanDiagnostics: clearScanDiagnostics,
  changeHistory: clearChangeHistory,
  priceHistory: async () => {
    await db.execute(sql`TRUNCATE ${cardPriceHistory}`);
  },
  scanStats: async () => {
    await db.execute(sql`TRUNCATE ${scanStats}`);
  },
  restorableDeletes: purgeAllDeletedItemsNow,
  matchValidation: clearMatchValidations,
};

export function isDataSectionBeingCleared(key: DataSectionKey): boolean {
  return sectionsBeingCleared.has(key);
}

export function startClearingDataSection(key: DataSectionKey): void {
  sectionsBeingCleared.add(key);
  clearSection[key]()
    .then(() => console.log(`[data-sections] Cleared stored ${key} data.`))
    .catch((err) => console.error(`[data-sections] Clearing stored ${key} data failed:`, err))
    .finally(() => sectionsBeingCleared.delete(key));
}
