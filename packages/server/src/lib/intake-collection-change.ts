import { and, eq, ne, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections, intakeLots, unmatchedCards } from "../db/schema";
import { findBulkJobForSubject } from "./bulk-jobs/jobs";
import { BULK_JOB_IN_PROGRESS_MESSAGE, INTAKE_LOCKING_BULK_JOB_KINDS } from "./constants/bulk-jobs";
import {
  INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE,
  INTAKE_COLLECTION_IS_SCANNING_MESSAGE,
  INTAKE_TARGET_HAS_NO_GAME_MESSAGE,
} from "./constants/business";
import type { IntakeLotRow } from "./interfaces/business";
import { getLocksForGuids } from "./scan-lock";
import { activateScanCollection } from "./scan-targets";

export async function openIntakeMoveFailure(
  tx: Transaction,
  orgId: string,
  row: IntakeLotRow,
): Promise<string | null> {
  if (await findBulkJobForSubject(tx, orgId, row.guid!, INTAKE_LOCKING_BULK_JOB_KINDS)) {
    return BULK_JOB_IN_PROGRESS_MESSAGE;
  }
  return row.collectionGuid && getLocksForGuids([row.collectionGuid])[row.collectionGuid]
    ? INTAKE_COLLECTION_IS_SCANNING_MESSAGE
    : null;
}

export async function openIntakeTargetFailure(
  tx: Transaction,
  row: IntakeLotRow,
  target: { id: number; sortsByGame: boolean },
): Promise<string | null> {
  if (target.sortsByGame) return INTAKE_TARGET_HAS_NO_GAME_MESSAGE;
  const otherOpenLot = await tx.query.intakeLots.findFirst({
    where: and(
      eq(intakeLots.collectionId, target.id),
      eq(intakeLots.status, "open"),
      eq(intakeLots.isDeleted, false),
      ne(intakeLots.id, row.id),
    ),
    columns: { id: true },
  });
  return otherOpenLot ? INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE : null;
}

export async function intakeHasNothingToMove(tx: Transaction, row: IntakeLotRow): Promise<boolean> {
  const result = await tx.execute(sql`
    SELECT (
      EXISTS (SELECT 1 FROM ${collectionCards} WHERE ${collectionCards.intakeLotId} = ${row.id})
      OR (${row.ownsCollection} AND EXISTS (
        SELECT 1 FROM ${collectionCards} WHERE ${collectionCards.collectionId} = ${row.collectionId}
      ))
      OR (${row.ownsCollection} AND EXISTS (
        SELECT 1 FROM ${unmatchedCards}
        WHERE ${unmatchedCards.collectionId} = ${row.collectionId} AND ${unmatchedCards.isDeleted} = false
      ))
    ) AS has_cards
  `);
  return (result.rows[0] as { has_cards: boolean } | undefined)?.has_cards !== true;
}

export async function pointOpenIntakeAt(
  tx: Transaction,
  orgId: string,
  row: IntakeLotRow,
  target: { id: number; guid: string; isNew: boolean },
): Promise<void> {
  const source = await tx.query.collections.findFirst({
    where: eq(collections.id, row.collectionId),
    columns: { isActive: true, isDeleted: true },
  });
  await tx
    .update(intakeLots)
    .set({ collectionId: target.id, ownsCollection: target.isNew, updatedAt: new Date() })
    .where(eq(intakeLots.id, row.id));
  if (source?.isActive && !source.isDeleted) await activateScanCollection(tx, orgId, target.guid);
}
