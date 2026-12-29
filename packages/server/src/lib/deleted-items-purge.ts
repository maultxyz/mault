import { eq, sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import {
  accuracyChecks,
  binHeights,
  binRoutes,
  binSets,
  bins,
  collectionCardStatsDirty,
  collectionCards,
  collections,
  csvExportTemplates,
  orgEvents,
  devices,
  feederConfigs,
  foilLightingCalibrationCards,
  fulfilmentOrders,
  importTemplates,
  intakeLots,
  ledRules,
  moduleConfigs,
  notificationRules,
  presetWorkflowSteps,
  presetWorkflows,
  shareLinks,
  shopCatalogs,
  soundClips,
  soundRules,
  storageLocations,
  tradeOffers,
  unmatchedCards,
} from "../db/schema";
import { automaticAuditRecorder } from "./audit/audit-log";
import { OBJECT_STORAGE_ENABLED } from "./constants/object-storage";
import type {
  DeletedItemsPurgeCounts,
  DeletedItemsPurgeOptions,
  DeletedItemsPurgeReport,
  PurgedParentRows,
} from "./interfaces/deleted-items-purge";
import { deleteObjectsAndWait } from "./object-storage";
import { foilMapKeysOf } from "./scan-images";
import { keepCardsLeavingIntakes } from "./removed-cards";
import { deleteShortLinks } from "./shortener-client";

export const TABLES_PURGED_WITHOUT_CHILD_ROWS = [
  { label: "accuracyCheck", table: accuracyChecks },
  { label: "soundRule", table: soundRules },
  { label: "ledRule", table: ledRules },
  { label: "notificationRule", table: notificationRules },
  { label: "importTemplate", table: importTemplates },
  { label: "csvExportTemplate", table: csvExportTemplates },
  { label: "orgEvent", table: orgEvents },
  { label: "binRoute", table: binRoutes },
  { label: "binHeight", table: binHeights },
  { label: "moduleConfig", table: moduleConfigs },
  { label: "bin", table: bins },
  { label: "presetWorkflowStep", table: presetWorkflowSteps },
  { label: "shopCatalog", table: shopCatalogs },
  { label: "fulfilmentOrder", table: fulfilmentOrders },
] as const;

export const TABLES_PURGED_WITH_STORED_OBJECTS = [
  { label: "unmatchedScan", table: unmatchedCards },
  { label: "soundClip", table: soundClips },
] as const;

export const TABLES_KEPT_WHILE_CARDS_REFERENCE_THEM = [
  { label: "intakeLot", table: intakeLots, cardColumn: collectionCards.intakeLotId },
  { label: "storageLocation", table: storageLocations, cardColumn: collectionCards.locationId },
] as const;

export const TABLES_PURGED_WITH_CHILD_ROWS = [
  { label: "binSet", table: binSets, purgeChildRows: purgeBinSetChildRows },
  { label: "presetWorkflow", table: presetWorkflows, purgeChildRows: purgePresetWorkflowChildRows },
  { label: "device", table: devices, purgeChildRows: purgeDeviceChildRows },
  { label: "collection", table: collections, purgeChildRows: purgeCollectionChildRows },
] as const;

type PurgedTable =
  | (typeof TABLES_PURGED_WITHOUT_CHILD_ROWS)[number]["table"]
  | (typeof TABLES_PURGED_WITH_STORED_OBJECTS)[number]["table"]
  | (typeof TABLES_KEPT_WHILE_CARDS_REFERENCE_THEM)[number]["table"]
  | (typeof TABLES_PURGED_WITH_CHILD_ROWS)[number]["table"];

const NOTHING_PURGED: PurgedParentRows = {
  wasPurged: false,
  childCounts: {},
  storedObjectKeys: [],
};

function deletedLongEnoughSql(table: PurgedTable, retentionDays: number): SQL {
  return sql`${table.isDeleted} AND ${table.deletedAt} < now() - make_interval(days => ${retentionDays}::int)`;
}

async function countRows(table: PurgedTable, condition: SQL): Promise<number> {
  const result = await db.execute<{ count: number }>(
    sql`SELECT count(*)::int AS count FROM ${table} WHERE ${condition}`,
  );
  return Number(result.rows[0]?.count ?? 0);
}

async function deleteRows(table: PurgedTable, condition: SQL): Promise<number> {
  const result = await db.execute(sql`DELETE FROM ${table} WHERE ${condition}`);
  return result.rowCount ?? 0;
}

async function deletedChildRowCount(tx: Transaction, statement: SQL): Promise<number> {
  const result = await tx.execute(statement);
  return result.rowCount ?? 0;
}

async function purgeBinSetChildRows(tx: Transaction, binSetId: number): Promise<PurgedParentRows> {
  const binCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${bins} WHERE ${bins.binSet} = ${binSetId}`,
  );
  return { wasPurged: true, childCounts: { bin: binCount }, storedObjectKeys: [] };
}

async function purgePresetWorkflowChildRows(
  tx: Transaction,
  workflowId: number,
): Promise<PurgedParentRows> {
  const stepCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${presetWorkflowSteps} WHERE ${presetWorkflowSteps.workflowId} = ${workflowId}`,
  );
  return { wasPurged: true, childCounts: { presetWorkflowStep: stepCount }, storedObjectKeys: [] };
}

async function purgeDeviceChildRows(tx: Transaction, deviceId: number): Promise<PurgedParentRows> {
  const binRouteCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${binRoutes} WHERE ${binRoutes.deviceId} = ${deviceId}`,
  );
  const binHeightCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${binHeights} WHERE ${binHeights.deviceId} = ${deviceId}`,
  );
  const moduleConfigCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${moduleConfigs} WHERE ${moduleConfigs.deviceId} = ${deviceId}`,
  );
  await tx.execute(sql`DELETE FROM ${feederConfigs} WHERE ${feederConfigs.deviceId} = ${deviceId}`);
  await tx.execute(
    sql`DELETE FROM ${foilLightingCalibrationCards} WHERE ${foilLightingCalibrationCards.deviceId} = ${deviceId}`,
  );
  return {
    wasPurged: true,
    childCounts: {
      binRoute: binRouteCount,
      binHeight: binHeightCount,
      moduleConfig: moduleConfigCount,
    },
    storedObjectKeys: [],
  };
}

async function purgeCollectionChildRows(
  tx: Transaction,
  collectionId: number,
): Promise<PurgedParentRows> {
  const intakeLotsUsedByOtherCollections = await tx.execute(sql`
    SELECT 1
    FROM ${intakeLots}
    WHERE ${intakeLots.collectionId} = ${collectionId}
      AND EXISTS (
        SELECT 1
        FROM ${collectionCards}
        WHERE ${collectionCards.intakeLotId} = ${intakeLots.id}
          AND ${collectionCards.collectionId} <> ${collectionId}
      )
    LIMIT 1
  `);
  if (intakeLotsUsedByOtherCollections.rows.length > 0) return NOTHING_PURGED;

  await tx.execute(sql`DELETE FROM ${tradeOffers} WHERE ${tradeOffers.collectionId} = ${collectionId}`);
  const purgedShareLinks = await tx.execute<{ short_code: string | null }>(sql`
    DELETE FROM ${shareLinks}
    WHERE ${shareLinks.collectionId} = ${collectionId}
    RETURNING ${shareLinks.shortCode} AS short_code
  `);
  const [purgedCollection] = await tx
    .select({ orgId: collections.orgId })
    .from(collections)
    .where(eq(collections.id, collectionId));
  if (purgedCollection) {
    await keepCardsLeavingIntakes(
      tx,
      automaticAuditRecorder(tx, purgedCollection.orgId),
      sql`cc.collection_id = ${collectionId} AND cc.intake_lot_id NOT IN (
        SELECT purged_lot.id FROM intake_lots purged_lot WHERE purged_lot.collection_id = ${collectionId}
      )`,
    );
  }
  const purgedCards = await tx.execute<{ image_key: string | null; back_image_key: string | null }>(sql`
    DELETE FROM ${collectionCards}
    WHERE ${collectionCards.collectionId} = ${collectionId}
    RETURNING ${collectionCards.capturedImageKey} AS image_key,
      ${collectionCards.capturedBackImageKey} AS back_image_key
  `);
  const purgedUnmatchedScans = await tx.execute<{
    image_key: string | null;
    back_image_key: string | null;
  }>(sql`
    DELETE FROM ${unmatchedCards}
    WHERE ${unmatchedCards.collectionId} = ${collectionId}
    RETURNING ${unmatchedCards.capturedImageKey} AS image_key,
      ${unmatchedCards.capturedBackImageKey} AS back_image_key
  `);
  const accuracyCheckCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${accuracyChecks} WHERE ${accuracyChecks.collectionId} = ${collectionId}`,
  );
  const intakeLotCount = await deletedChildRowCount(
    tx,
    sql`DELETE FROM ${intakeLots} WHERE ${intakeLots.collectionId} = ${collectionId}`,
  );
  await tx.execute(sql`
    DELETE FROM ${collectionCardStatsDirty}
    WHERE ${collectionCardStatsDirty.collectionId} = ${collectionId}
  `);
  await deleteShortLinks(
    purgedShareLinks.rows.flatMap((row) => (row.short_code ? [row.short_code] : [])),
  );
  return {
    wasPurged: true,
    childCounts: {
      card: purgedCards.rows.length,
      unmatchedScan: purgedUnmatchedScans.rows.length,
      accuracyCheck: accuracyCheckCount,
      intakeLot: intakeLotCount,
    },
    storedObjectKeys: [...purgedCards.rows, ...purgedUnmatchedScans.rows].flatMap((row) => [
      row.image_key,
      row.back_image_key,
    ]),
  };
}

async function purgeParentRow(
  parent: (typeof TABLES_PURGED_WITH_CHILD_ROWS)[number],
  parentId: number,
  retentionDays: number,
): Promise<PurgedParentRows> {
  return db.transaction(async (tx) => {
    const locked = await tx.execute(sql`
      SELECT 1
      FROM ${parent.table}
      WHERE ${parent.table.id} = ${parentId}
        AND ${deletedLongEnoughSql(parent.table, retentionDays)}
      FOR UPDATE
    `);
    if (locked.rows.length === 0) return NOTHING_PURGED;
    const purged = await parent.purgeChildRows(tx, parentId);
    if (!purged.wasPurged) return NOTHING_PURGED;
    await tx.execute(sql`DELETE FROM ${parent.table} WHERE ${parent.table.id} = ${parentId}`);
    return purged;
  });
}

async function assertStoredObjectsCanBeRemoved(): Promise<void> {
  if (OBJECT_STORAGE_ENABLED) return;
  const cardsWithStoredImages = await db.execute(sql`
    SELECT 1 FROM ${collectionCards} WHERE ${collectionCards.capturedImageKey} IS NOT NULL LIMIT 1
  `);
  if (cardsWithStoredImages.rows.length > 0) {
    throw new Error(
      "Cards have images in object storage, but object storage isn't configured here (SCAN_IMAGE_BUCKET, AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY). Purging would leave those images behind.",
    );
  }
}

function addCounts(target: DeletedItemsPurgeCounts, added: DeletedItemsPurgeCounts): void {
  for (const [label, count] of Object.entries(added)) {
    if (count > 0) target[label] = (target[label] ?? 0) + count;
  }
}

export async function purgeExpiredDeletedItems(
  options: DeletedItemsPurgeOptions,
): Promise<DeletedItemsPurgeReport> {
  const { retentionDays, onlyCountsWithoutDeleting } = options;
  const report: DeletedItemsPurgeReport = {
    purged: {},
    keptBecauseStillReferenced: {},
    storedObjectsRemoved: 0,
  };
  if (!onlyCountsWithoutDeleting) await assertStoredObjectsCanBeRemoved();
  const purgeOrCount = onlyCountsWithoutDeleting ? countRows : deleteRows;

  for (const { label, table } of TABLES_PURGED_WITHOUT_CHILD_ROWS) {
    addCounts(report.purged, {
      [label]: await purgeOrCount(table, deletedLongEnoughSql(table, retentionDays)),
    });
  }

  const expiredUnmatchedScans = deletedLongEnoughSql(unmatchedCards, retentionDays);
  const expiredOrgSoundClips = sql`${deletedLongEnoughSql(soundClips, retentionDays)} AND ${soundClips.orgId} IS NOT NULL`;
  if (onlyCountsWithoutDeleting) {
    addCounts(report.purged, {
      unmatchedScan: await countRows(unmatchedCards, expiredUnmatchedScans),
      soundClip: await countRows(soundClips, expiredOrgSoundClips),
    });
  } else {
    const purgedUnmatchedScans = await db.execute<{
      image_key: string | null;
      back_image_key: string | null;
    }>(sql`
      DELETE FROM ${unmatchedCards}
      WHERE ${expiredUnmatchedScans}
      RETURNING ${unmatchedCards.capturedImageKey} AS image_key,
        ${unmatchedCards.capturedBackImageKey} AS back_image_key
    `);
    const purgedSoundClips = await db.execute<{ storage_key: string | null }>(sql`
      DELETE FROM ${soundClips}
      WHERE ${expiredOrgSoundClips}
      RETURNING ${soundClips.storageKey} AS storage_key
    `);
    addCounts(report.purged, {
      unmatchedScan: purgedUnmatchedScans.rows.length,
      soundClip: purgedSoundClips.rows.length,
    });
    report.storedObjectsRemoved += await deleteObjectsAndWait([
      ...purgedUnmatchedScans.rows.flatMap((row) => [row.image_key, row.back_image_key]),
      ...purgedSoundClips.rows.map((row) => row.storage_key),
    ]);
  }

  for (const { label, table, cardColumn } of TABLES_KEPT_WHILE_CARDS_REFERENCE_THEM) {
    const expired = deletedLongEnoughSql(table, retentionDays);
    const referencedByCards = sql`EXISTS (SELECT 1 FROM ${collectionCards} WHERE ${cardColumn} = ${table.id})`;
    addCounts(report.purged, {
      [label]: await purgeOrCount(table, sql`${expired} AND NOT ${referencedByCards}`),
    });
    addCounts(report.keptBecauseStillReferenced, {
      [label]: await countRows(table, sql`${expired} AND ${referencedByCards}`),
    });
  }

  for (const parent of TABLES_PURGED_WITH_CHILD_ROWS) {
    const expiredParents = await db.execute<{ id: number }>(sql`
      SELECT ${parent.table.id} AS id
      FROM ${parent.table}
      WHERE ${deletedLongEnoughSql(parent.table, retentionDays)}
      ORDER BY ${parent.table.id}
    `);
    if (onlyCountsWithoutDeleting) {
      addCounts(report.purged, { [parent.label]: expiredParents.rows.length });
      continue;
    }
    for (const { id } of expiredParents.rows) {
      const purged = await purgeParentRow(parent, Number(id), retentionDays);
      if (!purged.wasPurged) {
        addCounts(report.keptBecauseStillReferenced, { [parent.label]: 1 });
        continue;
      }
      addCounts(report.purged, { [parent.label]: 1, ...purged.childCounts });
      report.storedObjectsRemoved += await deleteObjectsAndWait(purged.storedObjectKeys);
      await deleteObjectsAndWait(foilMapKeysOf(purged.storedObjectKeys));
    }
  }

  return report;
}
