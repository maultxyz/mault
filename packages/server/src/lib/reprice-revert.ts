import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { auditLog, collectionCards } from "../db/schema";
import { recordCardPriceChanges } from "./card-price-changes";
import { CARD_SELL_PRICE_CHANGED_ACTION } from "./constants/audit";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  CardPriceChangeDetails,
  CardPriceChangeInsert,
  RepriceRunChangeRow,
  RevertRepriceRunResult,
} from "./interfaces/card-price-changes";
import { pinFixedSellPrices } from "./reprice";

function auditedPrice(value: unknown): number | null {
  const price = (value as { price?: unknown } | null)?.price;
  return typeof price === "number" ? price : null;
}

export async function revertRepriceRun(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  runId: string,
): Promise<RevertRepriceRunResult> {
  const priceChangesOf = and(
    eq(auditLog.orgId, orgId),
    eq(auditLog.action, CARD_SELL_PRICE_CHANGED_ACTION),
  );
  const [alreadyReverted] = await tx
    .select({ id: auditLog.id })
    .from(auditLog)
    .where(and(priceChangesOf, sql`${auditLog.details} ->> 'revertsRunId' = ${runId}`))
    .limit(1);
  if (alreadyReverted) return { status: "already-reverted" };
  const rows = await tx
    .select({
      before: auditLog.before,
      after: auditLog.after,
      details: auditLog.details,
      collectionCardId: collectionCards.id,
    })
    .from(auditLog)
    .innerJoin(
      collectionCards,
      and(
        sql`${collectionCards.id} = ${auditLog.entityId}::int`,
        eq(collectionCards.orgId, orgId),
      ),
    )
    .where(and(priceChangesOf, sql`${auditLog.details} ->> 'runId' = ${runId}`));
  if (rows.length === 0) return { status: "not-found" };
  const changes: RepriceRunChangeRow[] = rows.map((row) => ({
    collectionCardId: row.collectionCardId,
    previousPrice: auditedPrice(row.before),
    nextPrice: auditedPrice(row.after),
    details: row.details as CardPriceChangeDetails,
  }));
  const currency = changes[0].details.currency;
  await pinFixedSellPrices(
    tx,
    orgId,
    changes.map((change) => ({ id: change.collectionCardId, fixedPrice: change.previousPrice })),
    currency,
  );
  const reverts: CardPriceChangeInsert[] = changes.map(({ collectionCardId, previousPrice, nextPrice, details }) => ({
    ...details,
    collectionCardId,
    previousPrice: nextPrice,
    nextPrice: previousPrice,
    source: "manual",
    ruleId: null,
    ruleName: null,
    runId: undefined,
    revertsRunId: runId,
  }));
  await recordCardPriceChanges(audit, reverts);
  return { status: "reverted", revertedCount: changes.length };
}
