import { afterTransactionCommit } from "../db/after-commit";
import { CARD_RESERVATION_ACTIVE_STATUSES, ORDERS_CHANGED_EVENT, type OrderLine } from "@magic-vault/shared";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardReservations, fulfilmentOrders } from "../db/schema";
import { logActivity } from "./activity-log";
import { automaticAuditRecorder } from "./audit/audit-log";
import { toOrderLines } from "./orders";
import { emitToOrg } from "./session-stream";
import { textArraySql, uuidArraySql } from "./sql-arrays";

interface EndedReservationLink {
  reservation_id: number;
  order_id: number;
  guest_name: string;
  scan_id: string | null;
}

function lineBelongsToEndedReservations(
  line: OrderLine,
  endedGuestNames: Set<string>,
  endedOrMissingScanIds: Set<string>,
): boolean {
  return (
    line.orderRef != null &&
    endedGuestNames.has(line.orderRef) &&
    line.allocations.length > 0 &&
    line.allocations.every((scanId) => endedOrMissingScanIds.has(scanId))
  );
}

async function missingScanIds(tx: Transaction, orgId: string, scanIds: string[]): Promise<Set<string>> {
  if (scanIds.length === 0) return new Set();
  const result = await tx.execute(sql`
    SELECT cc.guid::text AS scan_id
    FROM collection_cards cc
    WHERE cc.org_id = ${orgId}
      AND cc.guid = ANY(${uuidArraySql(scanIds)})
  `);
  const present = new Set((result.rows as { scan_id: string }[]).map((row) => row.scan_id));
  return new Set(scanIds.filter((scanId) => !present.has(scanId)));
}

export async function endPicksOfClosedReservations(tx: Transaction, orgId: string, now: Date): Promise<boolean> {
  const links = (
    await tx.execute(sql`
      SELECT r.id AS reservation_id, r.fulfilment_order_id AS order_id, r.guest_name,
        cc.guid::text AS scan_id
      FROM card_reservations r
      JOIN fulfilment_orders fo
        ON fo.id = r.fulfilment_order_id
        AND fo.org_id = r.org_id
        AND fo.status = 'open'
        AND fo.is_deleted = false
      LEFT JOIN collection_cards cc ON cc.id = r.collection_card_id AND cc.org_id = r.org_id
      WHERE r.org_id = ${orgId}
        AND r.fulfilment_order_id IS NOT NULL
        AND NOT (r.status = ANY(${textArraySql([...CARD_RESERVATION_ACTIVE_STATUSES])}))
    `)
  ).rows as unknown as EndedReservationLink[];
  if (links.length === 0) return false;
  const audit = automaticAuditRecorder(tx, orgId);
  const orderIds = [...new Set(links.map((link) => Number(link.order_id)))];
  const orders = await tx
    .select({ id: fulfilmentOrders.id, guid: fulfilmentOrders.guid, name: fulfilmentOrders.name, lines: fulfilmentOrders.lines })
    .from(fulfilmentOrders)
    .where(and(eq(fulfilmentOrders.orgId, orgId), inArray(fulfilmentOrders.id, orderIds)));
  for (const order of orders) {
    const orderLinks = links.filter((link) => Number(link.order_id) === order.id);
    const lines = toOrderLines(order.lines);
    const missing = await missingScanIds(tx, orgId, lines.flatMap((line) => line.allocations));
    const endedOrMissing = new Set([
      ...missing,
      ...orderLinks.flatMap((link) => (link.scan_id ? [link.scan_id] : [])),
    ]);
    const endedGuestNames = new Set(orderLinks.map((link) => link.guest_name));
    const keptLines = lines.filter((line) => !lineBelongsToEndedReservations(line, endedGuestNames, endedOrMissing));
    if (keptLines.length === 0) {
      await tx
        .update(fulfilmentOrders)
        .set({ status: "cancelled", closedAt: now, updatedAt: now })
        .where(and(eq(fulfilmentOrders.id, order.id), eq(fulfilmentOrders.status, "open")));
      await logActivity(audit, {
        action: "order.cancelled",
        summary: order.name,
        details: { orderGuid: order.guid },
      });
    } else if (keptLines.length < lines.length) {
      await tx
        .update(fulfilmentOrders)
        .set({ lines: keptLines, updatedAt: now })
        .where(eq(fulfilmentOrders.id, order.id));
    }
  }
  await tx
    .update(cardReservations)
    .set({ fulfilmentOrderId: null })
    .where(inArray(cardReservations.id, links.map((link) => Number(link.reservation_id))));
  afterTransactionCommit(tx, () => emitToOrg(orgId, ORDERS_CHANGED_EVENT, {}));
  return true;
}
