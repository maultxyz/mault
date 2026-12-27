import type { IntakeReopenPreview } from "@magic-vault/shared";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections, intakeLots } from "../db/schema";
import { logActivity } from "./activity-log";
import { lockOrgCardHolds, notHeldByCardReservationsSql } from "./card-reservation-sql";
import {
  INTAKE_COLLECTION_GONE_MESSAGE,
  INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE,
  INTAKE_NOT_CANCELLED_MESSAGE,
} from "./constants/business";
import { uniqueCollectionName } from "./intake";
import type { AuditRecorder } from "./interfaces/audit";
import type { IntakeLotRow } from "./interfaces/business";
import type { ReopenIntakeResult } from "./interfaces/intake-reopen";
import { notHeldForPickingSql } from "./order-reservations";
import {
  countKeptRemovedCards,
  loadDetachedCardIds,
  markRemovedCardsRestored,
  restoreRemovedCards,
} from "./removed-cards";
import { integerArraySql } from "./sql-arrays";

function detachedCardsWhere(
  orgId: string,
  row: Pick<IntakeLotRow, "collectionId" | "ownsCollection">,
  detachedCardIds: number[],
) {
  return and(
    eq(collectionCards.orgId, orgId),
    eq(collectionCards.collectionId, row.collectionId),
    isNull(collectionCards.intakeLotId),
    row.ownsCollection
      ? undefined
      : sql`${collectionCards.id} = ANY(${integerArraySql(detachedCardIds)})`,
    notHeldForPickingSql(orgId, sql`${collectionCards.guid}`),
    notHeldByCardReservationsSql(orgId, sql`${collectionCards.id}`),
  );
}

export async function loadIntakeReopenPreview(
  tx: Transaction,
  orgId: string,
  row: IntakeLotRow,
): Promise<IntakeReopenPreview> {
  const owner = { entityType: "intakeLot" as const, entityIds: [row.id] };
  const removed = await countKeptRemovedCards(tx, orgId, owner);
  const detachedCardIds = await loadDetachedCardIds(tx, orgId, owner);
  const [detached] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(collectionCards)
    .where(detachedCardsWhere(orgId, row, detachedCardIds));
  return { returningCardCount: (removed.get(row.id) ?? 0) + Number(detached?.count ?? 0) };
}

export async function reopenIntake(
  tx: Transaction,
  audit: AuditRecorder,
  row: IntakeLotRow,
): Promise<ReopenIntakeResult> {
  const { orgId } = audit.actor;
  if (row.status !== "cancelled") return { status: "failed", message: INTAKE_NOT_CANCELLED_MESSAGE };
  if (row.collectionDeleted && !row.ownsCollection) {
    return { status: "failed", message: INTAKE_COLLECTION_GONE_MESSAGE };
  }
  const otherOpenLot = await tx.query.intakeLots.findFirst({
    where: and(
      eq(intakeLots.collectionId, row.collectionId),
      eq(intakeLots.status, "open"),
      eq(intakeLots.isDeleted, false),
      ne(intakeLots.id, row.id),
    ),
    columns: { id: true },
  });
  if (otherOpenLot) return { status: "failed", message: INTAKE_COLLECTION_HAS_OPEN_LOT_MESSAGE };
  await lockOrgCardHolds(tx, orgId);
  const now = new Date();
  if (row.collectionDeleted) {
    await tx
      .update(collections)
      .set({
        isDeleted: false,
        name: await uniqueCollectionName(tx, orgId, row.collectionName),
        updatedAt: now,
      })
      .where(and(eq(collections.id, row.collectionId), eq(collections.orgId, orgId)));
  }
  await tx
    .update(intakeLots)
    .set({ status: "open", closedAt: null, closedByUserId: null, updatedAt: now })
    .where(eq(intakeLots.id, row.id));
  const owner = { entityType: "intakeLot" as const, entityIds: [row.id] };
  const detachedCardIds = await loadDetachedCardIds(tx, orgId, owner);
  const attached = await tx
    .update(collectionCards)
    .set({ intakeLotId: row.id, updatedAt: now })
    .where(detachedCardsWhere(orgId, row, detachedCardIds))
    .returning({ id: collectionCards.id });
  const restored = await restoreRemovedCards(tx, audit, owner);
  const restoredCards = restored.status === "restored" ? restored.cards : [];
  if (restored.status === "restored" && restoredCards.length === 0) {
    await markRemovedCardsRestored(audit, owner);
  }
  const restoredCardCount = attached.length + restoredCards.length;
  await logActivity(audit, {
    action: "intake.reopened",
    summary: row.customerName,
    details: { lotGuid: row.guid, cards: restoredCardCount },
  });
  return { status: "reopened", restoredCardCount, restoredCards };
}
