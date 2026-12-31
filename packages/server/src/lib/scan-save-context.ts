import { sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { intakeLotLockedByBulkJobSql } from "./bulk-jobs/jobs";
import {
  binSets,
  collectionCards,
  collections,
  devices,
  games,
  intakeLots,
  orgDailyScanUsage,
  presetWorkflowSteps,
  presetWorkflows,
} from "../db/schema";
import { binFillSql } from "../routes/collections/bin-limit";
import { UUID_PATTERN } from "./constants/validation";
import type {
  ScanSaveContext,
  ScanSaveContextInput,
  ScanSaveContextRow,
  UnmatchedSaveContext,
  UnmatchedSaveContextRow,
} from "./interfaces/scan-save-context";
import { todayUtc } from "./scan-usage";

export function toScanSaveContext(row: ScanSaveContextRow): ScanSaveContext {
  return {
    collection: {
      id: Number(row.collection_id),
      gameId: row.game_id == null ? null : Number(row.game_id),
      name: row.collection_name,
      lang: row.collection_lang,
      gameKey: row.game_key,
      gameName: row.game_name,
      sortsByGame: row.sorts_by_game === true,
      isPrivate: row.is_private === true,
    },
    scansToday: Number(row.scans_today ?? 0),
    isAlreadySaved: row.is_already_saved === true,
    scannedByDeviceId:
      row.scanned_by_device_id == null ? null : Number(row.scanned_by_device_id),
    openIntakeLotId:
      row.open_intake_lot_id == null ? null : Number(row.open_intake_lot_id),
    binFill: row.bin_fill ?? null,
    resortsMatchingCards: row.resorts_matching_cards === true,
    resortStartedAt:
      row.resort_started_at == null ? null : new Date(row.resort_started_at),
    workflowRunStartedAt:
      row.workflow_run_started_at == null ? null : new Date(row.workflow_run_started_at),
  };
}

function scannedByDeviceIdSql(orgId: string, deviceGuid: string | undefined): SQL {
  return deviceGuid && UUID_PATTERN.test(deviceGuid)
    ? sql`(
        SELECT d.id FROM ${devices} d
        WHERE d.guid = ${deviceGuid}::uuid AND d.org_id = ${orgId}
        LIMIT 1
      )`
    : sql`NULL::int`;
}

function collectionBinFillSql(
  orgId: string,
  binNumberToCheck: number | null | undefined,
  deviceGuid: string | undefined,
): SQL {
  return binNumberToCheck == null
    ? sql`NULL::json`
    : binFillSql({
        orgId,
        gameId: sql`col.game_id`,
        collectionId: sql`col.id`,
        binNumber: binNumberToCheck,
        deviceGuid,
      });
}

export async function loadUnmatchedSaveContext(
  tx: Transaction,
  { orgId, collectionGuid, deviceGuid, binNumberToCheck }: Omit<ScanSaveContextInput, "scanId">,
): Promise<UnmatchedSaveContext | null> {
  const result = await tx.execute(sql`
    SELECT
      col.id AS collection_id,
      ${scannedByDeviceIdSql(orgId, deviceGuid)} AS scanned_by_device_id,
      ${collectionBinFillSql(orgId, binNumberToCheck, deviceGuid)} AS bin_fill
    FROM ${collections} col
    WHERE col.guid = ${collectionGuid}::uuid
      AND col.org_id = ${orgId}
      AND col.is_deleted = false
    LIMIT 1
  `);
  const row = result.rows[0] as unknown as UnmatchedSaveContextRow | undefined;
  if (!row) return null;
  return {
    collectionId: Number(row.collection_id),
    scannedByDeviceId: row.scanned_by_device_id == null ? null : Number(row.scanned_by_device_id),
    binFill: row.bin_fill ?? null,
  };
}

export async function loadScanSaveContext(
  tx: Transaction,
  { orgId, collectionGuid, scanId, deviceGuid, binNumberToCheck }: ScanSaveContextInput,
): Promise<ScanSaveContext | null> {
  const scannedByDeviceId = scannedByDeviceIdSql(orgId, deviceGuid);
  const binFill = collectionBinFillSql(orgId, binNumberToCheck, deviceGuid);
  const result = await tx.execute(sql`
    SELECT
      col.id AS collection_id,
      col.game_id,
      col.name AS collection_name,
      col.lang AS collection_lang,
      col.sorts_by_game,
      col.is_private,
      g.key AS game_key,
      g.name AS game_name,
      COALESCE((
        SELECT u.scan_count FROM ${orgDailyScanUsage} u
        WHERE u.org_id = ${orgId} AND u.day = ${todayUtc()}::date
      ), 0)::int AS scans_today,
      EXISTS (
        SELECT 1 FROM ${collectionCards} saved WHERE saved.guid = ${scanId}::uuid
      ) AS is_already_saved,
      ${scannedByDeviceId} AS scanned_by_device_id,
      (
        SELECT il.id FROM ${intakeLots} il
        WHERE il.collection_id = col.id
          AND il.status = 'open'
          AND NOT ${intakeLotLockedByBulkJobSql(sql`il.guid`)}
          AND il.is_deleted = false
        LIMIT 1
      ) AS open_intake_lot_id,
      ${binFill} AS bin_fill,
      (
        SELECT s.skip_saving = false AND (
          s.is_resort_mode OR EXISTS (
            SELECT 1
            FROM ${presetWorkflows} w
            JOIN ${presetWorkflowSteps} st ON st.guid = w.active_step_guid
            WHERE w.org_id = col.org_id
              AND w.is_active
              AND w.is_deleted = false
              AND w.game_id IS NOT DISTINCT FROM col.game_id
              AND st.is_deleted = false
              AND st.preset_guid = s.guid
              AND st.is_resort_mode
          )
        )
        FROM ${binSets} s
        WHERE s.is_active
          AND s.is_deleted = false
          AND s.org_id = col.org_id
          AND s.game_id IS NOT DISTINCT FROM col.game_id
        LIMIT 1
      ) AS resorts_matching_cards,
      (
        SELECT s.resort_started_at
        FROM ${binSets} s
        WHERE s.is_active
          AND s.is_deleted = false
          AND s.org_id = col.org_id
          AND s.game_id IS NOT DISTINCT FROM col.game_id
        LIMIT 1
      ) AS resort_started_at,
      (
        SELECT first_preset.resort_started_at
        FROM ${binSets} s
        JOIN ${presetWorkflows} w
          ON w.org_id = col.org_id
          AND w.is_active
          AND w.is_deleted = false
          AND w.game_id IS NOT DISTINCT FROM col.game_id
        JOIN ${presetWorkflowSteps} st
          ON st.guid = w.active_step_guid
          AND st.is_deleted = false
          AND st.preset_guid = s.guid
          AND st.is_resort_mode
        JOIN LATERAL (
          SELECT first_step.preset_guid
          FROM ${presetWorkflowSteps} first_step
          WHERE first_step.workflow_id = w.id
            AND first_step.is_deleted = false
          ORDER BY first_step.position
          LIMIT 1
        ) first_step ON true
        JOIN ${binSets} first_preset
          ON first_preset.guid = first_step.preset_guid
          AND first_preset.org_id = col.org_id
          AND first_preset.id <> s.id
        WHERE s.is_active
          AND s.is_deleted = false
          AND s.org_id = col.org_id
          AND s.game_id IS NOT DISTINCT FROM col.game_id
        LIMIT 1
      ) AS workflow_run_started_at
    FROM ${collections} col
    LEFT JOIN ${games} g ON g.id = col.game_id
    WHERE col.guid = ${collectionGuid}::uuid
      AND col.org_id = ${orgId}
      AND col.is_deleted = false
    LIMIT 1
  `);
  const row = result.rows[0] as unknown as ScanSaveContextRow | undefined;
  return row ? toScanSaveContext(row) : null;
}
