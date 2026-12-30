import { and, eq, inArray, sql } from "drizzle-orm";
import { backgroundWorkDb, db, type Transaction } from "../../db";
import { collectionCards, unmatchedCards } from "../../db/schema";
import { OBJECT_STORAGE_ENABLED } from "../constants/object-storage";
import {
  SANDBOX_COPY_CHUNK_SIZE,
  SANDBOX_COPY_OBJECT_CONCURRENCY,
} from "../constants/sandbox-organizations";
import type { BulkJobHandler, BulkJobRow, SandboxCopyJobPlan } from "../interfaces/bulk-jobs";
import type {
  SandboxCopyItem,
  SandboxCopyScope,
  SandboxImageKeyRow,
} from "../interfaces/sandbox-organizations";
import { mapWithConcurrency } from "../map-with-concurrency";
import { copyObject } from "../object-storage";
import { invalidateOrgCardReadCaches, invalidateOrgReadCaches } from "../org-read-cache";
import { emitCollectionCardsChanged } from "../session-stream";
import { integerArraySql } from "../sql-arrays";
import { copyOrgRows } from "./copy-rows";
import { sandboxObjectKey } from "./identifiers";
import { collectionCardCopy, tableCopiesNeedingCards, unmatchedCardCopy } from "./table-copies";

function scopeOf({ plan }: BulkJobRow<SandboxCopyJobPlan>): SandboxCopyScope {
  return { sourceOrgId: plan.sourceOrgId, sandboxOrgId: plan.sandboxOrgId };
}

function rowIdsOf(items: SandboxCopyItem[], kind: "card" | "unmatchedCard"): number[] {
  return items.flatMap((item) => (item[0] === kind ? [item[1] as number] : []));
}

function imageKeysOf(rows: SandboxImageKeyRow[]): string[] {
  return rows.flatMap((row) =>
    [row.capturedImageKey, row.capturedBackImageKey].filter((key): key is string => !!key),
  );
}

async function loadCardImageKeys(
  tx: Transaction | typeof db,
  orgId: string,
  ids: number[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  return imageKeysOf(
    await tx
      .select({
        capturedImageKey: collectionCards.capturedImageKey,
        capturedBackImageKey: collectionCards.capturedBackImageKey,
      })
      .from(collectionCards)
      .where(and(eq(collectionCards.orgId, orgId), inArray(collectionCards.id, ids))),
  );
}

async function loadUnmatchedImageKeys(
  tx: Transaction | typeof db,
  orgId: string,
  ids: number[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  return imageKeysOf(
    await tx
      .select({
        capturedImageKey: unmatchedCards.capturedImageKey,
        capturedBackImageKey: unmatchedCards.capturedBackImageKey,
      })
      .from(unmatchedCards)
      .where(and(eq(unmatchedCards.orgId, orgId), inArray(unmatchedCards.id, ids))),
  );
}

export const sandboxCopyJobHandler: BulkJobHandler<SandboxCopyJobPlan> = {
  chunkSize: SANDBOX_COPY_CHUNK_SIZE,
  finishChangesNonCardData: false,
  leavesCardsUnchanged: true,
  async prepareChunk({ job, items }) {
    if (!OBJECT_STORAGE_ENABLED) return;
    const scope = scopeOf(job);
    const keys = [
      ...items.flatMap((item) => (item[0] === "file" ? [item[1]] : [])),
      ...(await loadCardImageKeys(db, scope.sourceOrgId, rowIdsOf(items, "card"))),
      ...(await loadUnmatchedImageKeys(db, scope.sourceOrgId, rowIdsOf(items, "unmatchedCard"))),
    ];
    await mapWithConcurrency([...new Set(keys)], SANDBOX_COPY_OBJECT_CONCURRENCY, (key) =>
      copyObject(key, sandboxObjectKey(scope, key)),
    );
  },
  async runChunk(tx, _audit, { job, items, totals }) {
    const scope = scopeOf(job);
    const cardIds = rowIdsOf(items, "card");
    const unmatchedIds = rowIdsOf(items, "unmatchedCard");
    if (unmatchedIds.length > 0) {
      const keys = await loadUnmatchedImageKeys(tx, scope.sourceOrgId, unmatchedIds);
      await copyOrgRows(tx, scope, unmatchedCardCopy(scope, keys, sql`s.id = ANY(${integerArraySql(unmatchedIds)})`));
    }
    if (cardIds.length > 0) {
      totals.changedCount += cardIds.length;
      const keys = await loadCardImageKeys(tx, scope.sourceOrgId, cardIds);
      await copyOrgRows(tx, scope, collectionCardCopy(scope, keys, sql`s.id = ANY(${integerArraySql(cardIds)})`));
    }
    return () => invalidateOrgCardReadCaches(scope.sandboxOrgId);
  },
  async finish(tx, _audit, job) {
    const scope = scopeOf(job);
    for (const copy of tableCopiesNeedingCards(scope)) await copyOrgRows(tx, scope, copy);
    return () => {
      backgroundWorkDb.execute(sql`ANALYZE ${collectionCards}`).catch((error: unknown) => {
        console.error("[sandbox] ANALYZE collection_cards after the copy failed:", error);
      });
      invalidateOrgReadCaches(scope.sandboxOrgId);
      emitCollectionCardsChanged(scope.sandboxOrgId, "*");
    };
  },
};
