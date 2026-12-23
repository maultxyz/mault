import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import type { Transaction } from "../db";
import { afterTransactionCommit } from "../db/after-commit";
import { collectionCards } from "../db/schema";
import { isPlatformStaff, type AppEnv } from "../middleware/auth";
import { withCardAudit } from "./audit/card-changes";
import { isFeatureEnabled } from "./feature-flags";
import { emitCollectionCardsChanged, emitToSession } from "./session-stream";
import { integerArraySql, uuidArraySql } from "./sql-arrays";
import type { AuditRecorder } from "./interfaces/audit";
import type { EmptiedBinCardsMove } from "./interfaces/bin-empty-into-collection";
import { INVALID_EMPTY_INTO_COLLECTION } from "./constants/bin-empty-into-collection";

export async function isBinEmptyIntoCollectionEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("binEmptyIntoCollection", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function resolveEmptyIntoCollectionId(
  tx: Transaction,
  orgId: string,
  binSetGameId: number | null,
  collectionGuid: string | null,
): Promise<number | null | typeof INVALID_EMPTY_INTO_COLLECTION> {
  if (collectionGuid == null) return null;
  if (binSetGameId == null) return INVALID_EMPTY_INTO_COLLECTION;
  const collection = await tx.query.collections.findFirst({
    where: (t, { eq, and }) =>
      and(
        eq(t.guid, collectionGuid),
        eq(t.orgId, orgId),
        eq(t.isDeleted, false),
        eq(t.gameId, binSetGameId),
        eq(t.sortsByGame, false),
      ),
    columns: { id: true },
  });
  return collection?.id ?? INVALID_EMPTY_INTO_COLLECTION;
}

export async function findEmptiedBinCardsToMove(
  tx: Transaction,
  input: {
    orgId: string;
    binSetId: number | null;
    binNumbers: number[];
    sourceCollectionId?: number | null;
    targetCollectionId?: number | null;
  },
): Promise<EmptiedBinCardsMove[]> {
  if (input.binNumbers.length === 0) return [];
  const sourceFilter =
    input.sourceCollectionId == null
      ? sql``
      : sql` AND cc.collection_id = ${input.sourceCollectionId}`;
  const result = await tx.execute(sql`
    SELECT emptied.bin_number, src.id AS source_collection_id, src.guid::text AS source_collection_guid,
      target.id AS target_collection_id, target.guid::text AS target_collection_guid,
      array_agg(cc.guid::text) AS scan_ids
    FROM unnest(${integerArraySql([...new Set(input.binNumbers)])}) AS emptied(bin_number)
    LEFT JOIN bins b ON b.bin_set = ${input.binSetId}::int
      AND b.is_deleted = false
      AND b.bin_number = emptied.bin_number
    JOIN collections target ON target.id = COALESCE(${input.targetCollectionId ?? null}::int, b.empty_into_collection_id)
      AND target.org_id = ${input.orgId} AND target.is_deleted = false
    JOIN collection_cards cc ON cc.org_id = ${input.orgId}
      AND cc.bin_number = emptied.bin_number
      AND cc.bin_emptied_at IS NULL
      AND cc.location_id IS NULL${sourceFilter}
    JOIN collections src ON src.id = cc.collection_id
      AND src.is_deleted = false
      AND src.game_id = target.game_id
      AND src.id <> target.id
    GROUP BY emptied.bin_number, src.id, src.guid, target.id, target.guid
  `);
  return (
    result.rows as {
      bin_number: number;
      source_collection_id: number;
      source_collection_guid: string;
      target_collection_id: number;
      target_collection_guid: string;
      scan_ids: string[];
    }[]
  ).map((row) => ({
    binNumber: Number(row.bin_number),
    sourceCollectionId: Number(row.source_collection_id),
    sourceCollectionGuid: row.source_collection_guid,
    targetCollectionId: Number(row.target_collection_id),
    targetCollectionGuid: row.target_collection_guid,
    scanIds: row.scan_ids,
  }));
}

export function targetCollectionIdsOfBin(
  moves: EmptiedBinCardsMove[],
  binNumber: number,
): number[] {
  return [
    ...new Set(
      moves
        .filter((move) => move.binNumber === binNumber)
        .map((move) => move.targetCollectionId),
    ),
  ];
}

export async function moveEmptiedBinCards(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  moves: EmptiedBinCardsMove[],
): Promise<number> {
  let movedCount = 0;
  for (const move of moves) {
    const where = and(
      eq(collectionCards.orgId, orgId),
      eq(collectionCards.collectionId, move.sourceCollectionId),
      sql`${collectionCards.guid} = ANY(${uuidArraySql(move.scanIds)})`,
    )!;
    const moved = await withCardAudit(tx, audit, { where }, () =>
      tx
        .update(collectionCards)
        .set({ collectionId: move.targetCollectionId, updatedAt: new Date() })
        .where(where)
        .returning({ guid: collectionCards.guid }),
    );
    const movedScanIds = moved.map((row) => row.guid!);
    movedCount += movedScanIds.length;
    if (movedScanIds.length === 0) continue;
    afterTransactionCommit(tx, () => {
      emitToSession(orgId, move.sourceCollectionGuid, "cards_removed", {
        scanIds: movedScanIds,
      });
      emitCollectionCardsChanged(orgId, move.sourceCollectionGuid);
      emitCollectionCardsChanged(orgId, move.targetCollectionGuid);
    });
  }
  return movedCount;
}
