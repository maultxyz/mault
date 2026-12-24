import { PRICES_CHANGED_EVENT, type BulkJob, type OrgPricing, type SellPriceConfig } from "@magic-vault/shared";
import { randomUUID } from "node:crypto";
import type { Context } from "hono";
import type { Transaction } from "../db";
import type { AppEnv } from "../middleware/auth";
import { logActivity } from "./activity-log";
import type { BulkJobStarter } from "./bulk-jobs/queue";
import { pricingCurrency } from "./card-pricing";
import { BULK_JOB_CHUNK_SIZE, NO_BULK_JOB_TOTALS } from "./constants/bulk-jobs";
import type { BulkJobHandler, RepriceJobPlan, RepriceUndoJobPlan } from "./interfaces/bulk-jobs";
import { sendPricesAfterRepriceInBackground } from "./marketplace-auto-price-updates";
import { acceptRepricedSellPrices } from "./price-warnings";
import { markOrgRepriced, repriceQueuedCards } from "./reprice";
import { revertRepriceChanges } from "./reprice-revert";
import { emitToOrg } from "./session-stream";

function announceChangedPrices(orgId: string): void {
  sendPricesAfterRepriceInBackground(orgId);
  emitToOrg(orgId, "collections_changed", {});
  emitToOrg(orgId, PRICES_CHANGED_EVENT, {});
}

function roundedMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export const repriceJobHandler: BulkJobHandler<RepriceJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: true,
  async runChunk(tx, audit, { job, items, totals }) {
    const { pricing, config, keepScanIds, runId, pricedAt } = job.plan;
    const summary = await repriceQueuedCards(tx, audit, job.orgId, {
      cardIds: items,
      pricing,
      config,
      keepScanIds,
      runId,
      pricedAt: new Date(pricedAt),
    });
    totals.changedCount += summary.changedCount;
    totals.valueBefore += summary.totalBefore;
    totals.valueAfter += summary.totalAfter;
    return () => {};
  },
  async finish(tx, audit, job) {
    const { pricing, pricedAt, isWholeOrg } = job.plan;
    const { changedCount, valueBefore, valueAfter } = job.totals ?? NO_BULK_JOB_TOTALS;
    await acceptRepricedSellPrices(tx, job.orgId, new Date(pricedAt));
    if (isWholeOrg) await markOrgRepriced(tx, job.orgId, new Date(pricedAt));
    if (changedCount > 0) {
      await logActivity(audit, {
        action: "cards.repriced",
        summary: `${changedCount}`,
        details: {
          count: changedCount,
          totalBefore: roundedMoney(valueBefore),
          totalAfter: roundedMoney(valueAfter),
          currency: pricingCurrency(pricing),
        },
      });
    }
    return () => announceChangedPrices(job.orgId);
  },
};

export const repriceUndoJobHandler: BulkJobHandler<RepriceUndoJobPlan> = {
  chunkSize: BULK_JOB_CHUNK_SIZE,
  finishChangesNonCardData: true,
  async runChunk(tx, audit, { job, items }) {
    await revertRepriceChanges(tx, audit, job.orgId, job.plan.runId, items);
    return () => {};
  },
  finish: async (_tx, _audit, job) => () => announceChangedPrices(job.orgId),
};

export function queueRepriceJob(
  tx: Transaction,
  c: Context<AppEnv>,
  jobs: BulkJobStarter,
  input: {
    cardIds: number[];
    pricing: OrgPricing;
    config: SellPriceConfig;
    isWholeOrg: boolean;
    keepScanIds: string[];
    runId: string | null;
  },
): Promise<BulkJob> {
  const { cardIds, ...settings } = input;
  return jobs.queue(tx, c, {
    subjectGuid: randomUUID(),
    subjectName: "",
    plan: { kind: "reprice", ...settings, pricedAt: new Date().toISOString(), items: cardIds },
  });
}

export function queueRepriceUndoJob(
  tx: Transaction,
  c: Context<AppEnv>,
  jobs: BulkJobStarter,
  runId: string,
  changeIds: number[],
): Promise<BulkJob> {
  return jobs.queue(tx, c, {
    subjectGuid: runId,
    subjectName: "",
    plan: { kind: "repriceUndo", runId, items: changeIds },
  });
}
