import { and, eq, sql, type SQL } from "drizzle-orm";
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
import { integerArraySql } from "./sql-arrays";

function auditedPrice(value: unknown): number | null {
  const price = (value as { price?: unknown } | null)?.price;
  return typeof price === "number" ? price : null;
}

function priceChangesOf(orgId: string): SQL {
  return and(eq(auditLog.orgId, orgId), eq(auditLog.action, CARD_SELL_PRICE_CHANGED_ACTION))!;
}

function changesOfRunSql(orgId: string, runId: string): SQL {
  return and(priceChangesOf(orgId), sql`${auditLog.details} ->> 'runId' = ${runId}`)!;
}

const changedCardJoinSql = (orgId: string): SQL =>
  and(sql`${collectionCards.id} = ${auditLog.entityId}::int`, eq(collectionCards.orgId, orgId))!;

export async function isRepriceRunReverted(
  tx: Transaction,
  orgId: string,
  runId: string,
): Promise<boolean> {
  const [reverted] = await tx
    .select({ id: auditLog.id })
    .from(auditLog)
    .where(and(priceChangesOf(orgId), sql`${auditLog.details} ->> 'revertsRunId' = ${runId}`))
    .limit(1);
  return reverted !== undefined;
}

export async function loadRepriceRunChangeIds(
  tx: Transaction,
  orgId: string,
  runId: string,
): Promise<number[]> {
  const rows = await tx
    .select({ id: auditLog.id })
    .from(auditLog)
    .innerJoin(collectionCards, changedCardJoinSql(orgId))
    .where(changesOfRunSql(orgId, runId))
    .orderBy(auditLog.id);
  return rows.map((row) => row.id);
}

export async function revertRepriceChanges(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  runId: string,
  changeIds: number[] | null,
): Promise<number> {
  const rows = await tx
    .select({
      before: auditLog.before,
      after: auditLog.after,
      details: auditLog.details,
      collectionCardId: collectionCards.id,
    })
    .from(auditLog)
    .innerJoin(collectionCards, changedCardJoinSql(orgId))
    .where(
      and(
        changesOfRunSql(orgId, runId),
        changeIds ? sql`${auditLog.id} = ANY(${integerArraySql(changeIds)})` : undefined,
      ),
    );
  if (rows.length === 0) return 0;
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
  return changes.length;
}

export async function revertRepriceRun(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  runId: string,
): Promise<RevertRepriceRunResult> {
  if (await isRepriceRunReverted(tx, orgId, runId)) return { status: "already-reverted" };
  const revertedCount = await revertRepriceChanges(tx, audit, orgId, runId, null);
  return revertedCount === 0 ? { status: "not-found" } : { status: "reverted", revertedCount };
}
