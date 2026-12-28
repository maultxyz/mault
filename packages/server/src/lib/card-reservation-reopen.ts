import { CARD_RESERVATION_CLOSED_STATUSES, CARD_RESERVATION_QUEUE_MAX } from "@magic-vault/shared";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardReservations, cardSales, collectionCards } from "../db/schema";
import { logActivity } from "./activity-log";
import { cardReservationQueuesByCard } from "./card-reservation-settlement";
import { lockOrgCardHolds } from "./card-reservation-sql";
import {
  loadActiveCardReservationRows,
  reopenableReservationIds,
  selectedReservationSql,
  settleWhileLocked,
} from "./card-reservations";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  CardReservationRow,
  CloseCardReservationsInput,
  ReopenCardReservationsResult,
} from "./interfaces/card-reservations";
import { notHeldForPickingSql } from "./order-reservations";
import { restoreRemovedCards } from "./removed-cards";
import { uuidArraySql } from "./sql-arrays";

async function loadClosedReservations(tx: Transaction, input: CloseCardReservationsInput) {
  return tx
    .select({
      reservation: cardReservations,
      cardExists: sql<boolean>`${collectionCards.id} IS NOT NULL`,
      isFree: sql<boolean>`${collectionCards.id} IS NULL OR ${notHeldForPickingSql(input.orgId, sql`${collectionCards.guid}`)}`,
    })
    .from(cardReservations)
    .leftJoin(collectionCards, eq(collectionCards.id, cardReservations.collectionCardId))
    .where(
      and(
        eq(cardReservations.orgId, input.orgId),
        inArray(cardReservations.status, [...CARD_RESERVATION_CLOSED_STATUSES]),
        selectedReservationSql(input.selection),
      ),
    )
    .orderBy(asc(cardReservations.createdAt), asc(cardReservations.id));
}

function reopenedStateOf(reservation: CardReservationRow) {
  const wasCollected = reservation.status === "collected";
  return {
    status: "waiting",
    closedAt: null,
    closedByUserId: null,
    holdStartedAt: null,
    holdExpiresAt: null,
    guestAlert: null,
    guestAlertAt: null,
    pulledAt: wasCollected ? reservation.pulledAt : null,
    fulfilmentOrderId: wasCollected ? reservation.fulfilmentOrderId : null,
  };
}

export async function reopenCardReservations(
  tx: Transaction,
  audit: AuditRecorder,
  input: CloseCardReservationsInput,
): Promise<ReopenCardReservationsResult> {
  const { orgId } = input;
  await lockOrgCardHolds(tx, orgId);
  const now = new Date();
  await settleWhileLocked(tx, orgId, now);
  const closed = await loadClosedReservations(tx, input);
  if (closed.length === 0) return { status: "not-found" };
  const reopenableIds = await reopenableReservationIds(
    tx,
    orgId,
    closed.map(({ reservation, cardExists }) => ({ ...reservation, cardExists })),
  );
  const queues = cardReservationQueuesByCard(await loadActiveCardReservationRows(tx, orgId));
  const reopening = closed
    .filter(({ reservation, isFree }) => {
      const queue = queues.get(reservation.collectionCardId) ?? [];
      return (
        isFree &&
        reopenableIds.has(reservation.id) &&
        queue.length < CARD_RESERVATION_QUEUE_MAX &&
        !queue.some((row) => row.guestKeyHash === reservation.guestKeyHash)
      );
    })
    .map(({ reservation }) => reservation);
  if (reopening.length === 0) return { status: "cards-unavailable" };
  const collectedIds = reopening
    .filter((reservation) => reservation.status === "collected")
    .map((reservation) => reservation.id);
  const restored = await restoreRemovedCards(tx, audit, {
    entityType: "cardReservation",
    entityIds: collectedIds,
  });
  if (restored.status === "collection-gone") return { status: "collection-gone" };
  if (restored.cards.length > 0) {
    await tx
      .delete(cardSales)
      .where(
        and(
          eq(cardSales.orgId, orgId),
          eq(cardSales.soldThrough, "reservation"),
          sql`${cardSales.scanId} = ANY(${uuidArraySql(restored.cards.map((card) => card.scanId))})`,
        ),
      );
  }
  for (const reservation of reopening) {
    await tx
      .update(cardReservations)
      .set(reopenedStateOf(reservation))
      .where(eq(cardReservations.id, reservation.id));
  }
  await settleWhileLocked(tx, orgId, now);
  await logActivity(audit, {
    action: "reservation.reopened",
    summary: reopening[0].guestName,
    details: {
      requestGuid: reopening[0].requestGuid,
      count: reopening.length,
      restoredCards: restored.cards.length,
    },
  });
  return {
    status: "reopened",
    reopened: {
      reopenedCount: reopening.length,
      skippedCount: closed.length - reopening.length,
    },
    restoredCards: restored.cards,
  };
}
