import {
  READY_TO_LIST_CARD_TAG,
  type CardTagsChangedEvent,
  type MarkedReadyToListBatch,
  type ReadyToListBatch,
  type ReadyToListScope,
} from "@magic-vault/shared";
import { inArray, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { afterTransactionCommit } from "../db/after-commit";
import { collectionCards } from "../db/schema";
import { withCardAudit } from "./audit/card-changes";
import { READY_TO_LIST_BATCH_SIZE } from "./constants/ready-to-list";
import type { AuditRecorder } from "./interfaces/audit";
import type { ReadyToListCard, ReadyToListSelection } from "./interfaces/ready-to-list";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { emitCollectionCardsChanged, emitToSession } from "./session-stream";

const AWAITS_REVIEW_SQL = sql`((cc.has_alternative_matches OR cc.low_confidence_match) AND NOT cc.is_corrected AND NOT cc.is_reviewed)`;

function unlistedStockFromSql(orgId: string, conditions: SQL[]): SQL {
  return sql`
    FROM collection_cards cc
    JOIN collections c ON c.id = cc.collection_id AND c.org_id = ${orgId} AND c.is_deleted = false
    WHERE cc.org_id = ${orgId}
      AND cc.guid IS NOT NULL
      AND cc.marketplace_listings = '{}'::jsonb
      AND ${sql.join(conditions, sql` AND `)}`;
}

async function selectCards(tx: Transaction, fromSql: SQL, batchSize: number): Promise<ReadyToListSelection> {
  const result = await tx.execute(sql`
    SELECT cc.id, cc.guid::text AS scan_id, c.guid::text AS collection_guid, count(*) OVER ()::int AS total
    ${fromSql}
    ORDER BY cc.id
    LIMIT ${batchSize}
  `);
  const rows = result.rows as { id: number; scan_id: string; collection_guid: string; total: number }[];
  return {
    cards: rows.map((row) => ({ id: Number(row.id), scanId: row.scan_id, collectionGuid: row.collection_guid })),
    remainingCardCount: (rows[0]?.total ?? 0) - rows.length,
  };
}

async function setReadyToList(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  { cards, remainingCardCount }: ReadyToListSelection,
  readyToListAt: Date | null,
): Promise<ReadyToListBatch> {
  const cardIds = cards.map((card) => card.id);
  if (cardIds.length > 0) {
    await withCardAudit(tx, audit, cardIds, () =>
      tx.update(collectionCards).set({ readyToListAt }).where(inArray(collectionCards.id, cardIds)),
    );
    afterTransactionCommit(tx, () => announceReadyToList(orgId, cards, readyToListAt !== null));
  }
  return {
    changedCardCount: cards.length,
    remainingCardCount,
    changedCollectionGuids: [...new Set(cards.map((card) => card.collectionGuid))],
  };
}

function announceReadyToList(orgId: string, cards: ReadyToListCard[], enabled: boolean): void {
  const scanIdsByCollection = new Map<string, string[]>();
  for (const { collectionGuid, scanId } of cards) {
    const scanIds = scanIdsByCollection.get(collectionGuid) ?? [];
    scanIds.push(scanId);
    scanIdsByCollection.set(collectionGuid, scanIds);
  }
  for (const [collectionGuid, scanIds] of scanIdsByCollection) {
    const event: CardTagsChangedEvent = { scanIds, tags: [READY_TO_LIST_CARD_TAG], enabled };
    emitToSession(orgId, collectionGuid, "cards_tags_changed", event);
    emitCollectionCardsChanged(orgId, collectionGuid);
  }
}

export async function markStockReadyToList(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  scope: ReadyToListScope,
  markedAt: Date,
  batchSize = READY_TO_LIST_BATCH_SIZE,
): Promise<MarkedReadyToListBatch> {
  const unmarked = [
    sql`cc.ready_to_list_at IS NULL`,
    inventoryCardSql(sql`cc.intake_lot_id`),
    businessCardSql(sql`cc.collection_id`, sql`cc.location_id`),
    ...(scope.collectionGuid ? [sql`c.guid = ${scope.collectionGuid}::uuid`] : []),
    ...(scope.intakeGuid
      ? [
          sql`cc.intake_lot_id = (
            SELECT il.id FROM intake_lots il WHERE il.guid = ${scope.intakeGuid}::uuid AND il.org_id = ${orgId}
          )`,
        ]
      : []),
  ];
  const skipped = await tx.execute(sql`
    SELECT count(*)::int AS total ${unlistedStockFromSql(orgId, [...unmarked, AWAITS_REVIEW_SQL])}
  `);
  const selection = await selectCards(
    tx,
    unlistedStockFromSql(orgId, [...unmarked, sql`NOT ${AWAITS_REVIEW_SQL}`]),
    batchSize,
  );
  return {
    ...(await setReadyToList(tx, audit, orgId, selection, markedAt)),
    markedAt: markedAt.toISOString(),
    skippedForReviewCardCount: Number((skipped.rows[0] as { total: number }).total),
  };
}

export async function undoStockReadyToList(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  markedAt: Date,
  batchSize = READY_TO_LIST_BATCH_SIZE,
): Promise<ReadyToListBatch> {
  const selection = await selectCards(
    tx,
    unlistedStockFromSql(orgId, [sql`cc.ready_to_list_at = ${markedAt.toISOString()}::timestamp`]),
    batchSize,
  );
  return setReadyToList(tx, audit, orgId, selection, null);
}
