import { TRADE_SALES_CHANNEL, toCardCondition, type OrderLine } from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, fulfilmentOrders, tradeOffers } from "../db/schema";
import { logActivity } from "./activity-log";
import type { AuditRecorder } from "./interfaces/audit";
import type { CreateTradeOfferPickInput } from "./interfaces/trade-offers";
import { loadOrgPricing } from "./price-source";
import { uuidArraySql } from "./sql-arrays";
import { loadCurrentWantedCards, storedCardPrice } from "./trade-offers";

export async function createTradeOfferPick(
  tx: Transaction,
  audit: AuditRecorder,
  input: CreateTradeOfferPickInput,
): Promise<string> {
  const pricing = await loadOrgPricing(tx, input.orgId);
  const { cardsByScanId } = await loadCurrentWantedCards(tx, input.orgId, input.scanIds);
  const rows = await tx
    .select({
      scanId: collectionCards.guid,
      cardName: collectionCards.cardName,
      setCode: collectionCards.cardSet,
      setName: collectionCards.cardSetName,
      collectorNumber: collectionCards.cardCollectorNumber,
      condition: collectionCards.condition,
      isFoil: collectionCards.isFoil,
    })
    .from(collectionCards)
    .where(
      and(
        eq(collectionCards.orgId, input.orgId),
        sql`${collectionCards.guid} = ANY(${uuidArraySql(input.scanIds)})`,
      ),
    );
  const lines: OrderLine[] = rows.flatMap((row) => {
    if (!row.scanId) return [];
    const card = cardsByScanId.get(row.scanId);
    return [
      {
        name: row.cardName ?? "",
        setCode: row.setCode,
        setName: row.setName,
        collectorNumber: row.collectorNumber,
        condition: toCardCondition(row.condition),
        isFoil: row.isFoil,
        quantity: 1,
        orderRef: input.guestName,
        unitPrice: card ? storedCardPrice(card, pricing) : null,
        allocations: [row.scanId],
        picked: [],
      },
    ];
  });
  const name = input.pickName?.trim() || input.guestName;
  const [created] = await tx
    .insert(fulfilmentOrders)
    .values({
      orgId: input.orgId,
      name,
      source: "generic",
      salesChannel: TRADE_SALES_CHANNEL,
      lines,
      createdByUserId: input.userId,
    })
    .returning({ id: fulfilmentOrders.id, guid: fulfilmentOrders.guid });
  await tx
    .update(tradeOffers)
    .set({ fulfilmentOrderId: created.id, remainingPickScanIds: null })
    .where(and(eq(tradeOffers.orgId, input.orgId), eq(tradeOffers.guid, input.tradeOfferGuid)));
  await logActivity(audit, {
    action: "order.created",
    summary: name,
    details: {
      orderGuid: created.guid,
      lines: lines.length,
      quantity: lines.length,
      tradeOfferGuid: input.tradeOfferGuid,
    },
  });
  return created.guid ?? "";
}

export async function isTradeOfferPick(tx: Transaction, orgId: string, orderId: number): Promise<boolean> {
  const [row] = await tx
    .select({ id: tradeOffers.id })
    .from(tradeOffers)
    .where(and(eq(tradeOffers.orgId, orgId), eq(tradeOffers.fulfilmentOrderId, orderId)))
    .limit(1);
  return !!row;
}
