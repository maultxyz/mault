import {
  isActiveCardReservationStatus,
  type CardReservationStatus,
  type OrderLine,
  type OrderReopenPreview,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardReservations, cardSales, fulfilmentOrders } from "../db/schema";
import { logActivity } from "./activity-log";
import { lockOrgCardHolds } from "./card-reservation-sql";
import { settleCardReservations } from "./card-reservations";
import {
  PICK_ALREADY_OPEN_MESSAGE,
  PICK_RESERVATIONS_CLOSED_MESSAGE,
  PICK_SOLD_CARDS_NOT_KEPT_MESSAGE,
  REOPEN_COLLECTION_GONE_MESSAGE,
} from "./constants/business";
import type { AuditRecorder } from "./interfaces/audit";
import type { ReopenableOrderRow, ReopenOrderResult } from "./interfaces/order-reopen";
import { allocateOrderLines, toOrderLines } from "./orders";
import { countKeptRemovedCards, restoreRemovedCards } from "./removed-cards";
import { endPicksOfClosedReservations } from "./reservation-pick-cleanup";
import { textArraySql, uuidArraySql } from "./sql-arrays";

export async function loadOrderReopenPreview(
  tx: Transaction,
  orgId: string,
  row: Pick<ReopenableOrderRow, "id">,
): Promise<OrderReopenPreview> {
  const [sales] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(cardSales)
    .where(and(eq(cardSales.orgId, orgId), eq(cardSales.orderId, row.id)));
  const kept = await countKeptRemovedCards(tx, orgId, {
    entityType: "fulfilmentOrder",
    entityIds: [row.id],
  });
  const returningCardCount = kept.get(row.id) ?? 0;
  return {
    returningCardCount,
    isBlockedByMissingCards: Number(sales?.count ?? 0) > returningCardCount,
  };
}

async function onlyHasClosedReservations(tx: Transaction, orgId: string, orderId: number): Promise<boolean> {
  const linked = await tx
    .select({ status: cardReservations.status })
    .from(cardReservations)
    .where(and(eq(cardReservations.orgId, orgId), eq(cardReservations.fulfilmentOrderId, orderId)));
  return (
    linked.length > 0 &&
    !linked.some((reservation) => isActiveCardReservationStatus(reservation.status as CardReservationStatus))
  );
}

async function takeBackHeldReservations(
  tx: Transaction,
  orgId: string,
  orderId: number,
  lines: OrderLine[],
): Promise<void> {
  const requested = lines.flatMap((line) =>
    line.orderRef ? line.allocations.map((scanId) => ({ scanId, orderRef: line.orderRef ?? "" })) : [],
  );
  if (requested.length === 0) return;
  await tx.execute(sql`
    UPDATE card_reservations cr
    SET fulfilment_order_id = ${orderId},
      pulled_at = NULL,
      guest_alert = CASE WHEN cr.guest_alert = 'readyForPickup' THEN 'held' ELSE cr.guest_alert END
    FROM collection_cards cc,
      unnest(
        ${uuidArraySql(requested.map((card) => card.scanId))},
        ${textArraySql(requested.map((card) => card.orderRef))}
      ) AS line_card(scan_id, order_ref)
    WHERE cc.guid = line_card.scan_id
      AND cc.org_id = ${orgId}
      AND cr.collection_card_id = cc.id
      AND cr.org_id = ${orgId}
      AND cr.status = 'ready'
      AND cr.guest_name = line_card.order_ref
      AND (
        cr.fulfilment_order_id IS NULL
        OR cr.fulfilment_order_id = ${orderId}
        OR NOT EXISTS (
          SELECT 1 FROM fulfilment_orders other
          WHERE other.id = cr.fulfilment_order_id AND other.status = 'open' AND other.is_deleted = false
        )
      )
  `);
}

function countUnfilled(lines: OrderLine[]): number {
  return lines.reduce((sum, line) => sum + Math.max(line.quantity - line.allocations.length, 0), 0);
}

export async function reopenOrder(
  tx: Transaction,
  audit: AuditRecorder,
  row: ReopenableOrderRow,
): Promise<ReopenOrderResult> {
  const { orgId } = audit.actor;
  if (row.status === "open") return { status: "failed", message: PICK_ALREADY_OPEN_MESSAGE };
  await lockOrgCardHolds(tx, orgId);
  await settleCardReservations(tx, orgId);
  if (await onlyHasClosedReservations(tx, orgId, row.id)) {
    return { status: "failed", message: PICK_RESERVATIONS_CLOSED_MESSAGE };
  }
  const preview = await loadOrderReopenPreview(tx, orgId, row);
  if (preview.isBlockedByMissingCards) {
    return { status: "failed", message: PICK_SOLD_CARDS_NOT_KEPT_MESSAGE };
  }
  const restored = await restoreRemovedCards(tx, audit, {
    entityType: "fulfilmentOrder",
    entityIds: [row.id],
  });
  if (restored.status === "collection-gone") {
    return { status: "failed", message: REOPEN_COLLECTION_GONE_MESSAGE };
  }
  const removedSales = await tx
    .delete(cardSales)
    .where(and(eq(cardSales.orgId, orgId), eq(cardSales.orderId, row.id)))
    .returning({ id: cardSales.id });
  const closedLines = toOrderLines(row.lines);
  await takeBackHeldReservations(tx, orgId, row.id, closedLines);
  const now = new Date();
  await tx
    .update(fulfilmentOrders)
    .set({
      status: "open",
      closedAt: null,
      closedByUserId: null,
      lines: row.status === "cancelled" ? closedLines.map((line) => ({ ...line, picked: [] })) : closedLines,
      updatedAt: now,
    })
    .where(eq(fulfilmentOrders.id, row.id));
  await endPicksOfClosedReservations(tx, orgId, now);
  const [reopened] = await tx
    .select({ lines: fulfilmentOrders.lines })
    .from(fulfilmentOrders)
    .where(eq(fulfilmentOrders.id, row.id));
  const lines = await allocateOrderLines(tx, orgId, row.id, toOrderLines(reopened.lines));
  await tx.update(fulfilmentOrders).set({ lines }).where(eq(fulfilmentOrders.id, row.id));
  await logActivity(audit, {
    action: "order.reopened",
    summary: row.name,
    details: {
      orderGuid: row.guid,
      restoredCards: restored.cards.length,
      removedSales: removedSales.length,
    },
  });
  return {
    status: "reopened",
    reopened: {
      restoredCardCount: restored.cards.length,
      removedSaleCount: removedSales.length,
      unfilledCardCount: countUnfilled(lines),
    },
    restoredCards: restored.cards,
  };
}
