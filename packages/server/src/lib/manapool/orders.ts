import type { OrderLineInput } from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { db, type Transaction } from "../../db";
import { fulfilmentOrders } from "../../db/schema";
import { logActivity } from "../activity-log";
import {
  MANAPOOL_CONDITIONS,
  MANAPOOL_LANGUAGE_IDS,
  MANAPOOL_ORDER_NAME_PREFIX,
  MANAPOOL_ORDER_SOURCE,
  MANAPOOL_SINGLE_PRODUCT_TYPE,
} from "../constants/manapool";
import type { AuditRecorder } from "../interfaces/audit";
import type { ManapoolOrder } from "../interfaces/manapool";
import { allocateOrderLines, normalizeOrderLines } from "../orders";

const LANGUAGES_BY_MANAPOOL_ID = new Map(
  Object.entries(MANAPOOL_LANGUAGE_IDS).map(([lang, languageId]) => [languageId, lang]),
);

export function manapoolOrderLines(order: ManapoolOrder): OrderLineInput[] {
  const lines = order.items.flatMap((item) => {
    const single = item.product.single;
    if (item.product_type !== MANAPOOL_SINGLE_PRODUCT_TYPE || !single || item.quantity_to_ship < 1) return [];
    return [
      {
        name: single.name,
        setCode: single.set.toLowerCase(),
        collectorNumber: single.number,
        condition: MANAPOOL_CONDITIONS[single.condition_id] ?? null,
        isFoil: single.finish_id !== "NF",
        language: LANGUAGES_BY_MANAPOOL_ID.get(single.language_id) ?? null,
        quantity: item.quantity_to_ship,
        unitPrice: item.price_cents / 100,
        orderRef: order.label,
        tcgplayerProductId: single.tcgplayer_id,
      },
    ];
  });
  return lines.length > 0 ? (normalizeOrderLines(lines) ?? []) : [];
}

export async function importedManapoolOrderIds(tx: Transaction | typeof db, orgId: string, orderIds: string[]): Promise<Set<string>> {
  if (orderIds.length === 0) return new Set();
  const rows = await tx
    .select({ externalOrderId: fulfilmentOrders.externalOrderId })
    .from(fulfilmentOrders)
    .where(
      and(
        eq(fulfilmentOrders.orgId, orgId),
        eq(fulfilmentOrders.source, MANAPOOL_ORDER_SOURCE),
        inArray(fulfilmentOrders.externalOrderId, orderIds),
      ),
    );
  return new Set(rows.flatMap((row) => (row.externalOrderId ? [row.externalOrderId] : [])));
}

export async function createManapoolOrderPick(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  createdByUserId: string | null,
  order: ManapoolOrder,
): Promise<{ guid: string; name: string } | null> {
  const lines = manapoolOrderLines(order);
  if (lines.length === 0) return null;
  const name = `${MANAPOOL_ORDER_NAME_PREFIX} ${order.label}`;
  const [created] = await tx
    .insert(fulfilmentOrders)
    .values({
      orgId,
      name,
      source: MANAPOOL_ORDER_SOURCE,
      salesChannel: "manapool",
      externalOrderId: order.id,
      lines: await allocateOrderLines(tx, orgId, null, lines),
      createdByUserId,
    })
    .onConflictDoNothing()
    .returning({ guid: fulfilmentOrders.guid });
  if (!created) return null;
  await logActivity(audit, {
    action: "order.created",
    summary: name,
    details: {
      orderGuid: created.guid,
      lines: lines.length,
      quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
    },
  });
  return { guid: created.guid, name };
}
