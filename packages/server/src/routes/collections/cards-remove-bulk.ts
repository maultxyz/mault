import type { BulkJob, BulkJobQueued } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import {
  logBulkCardsActivity,
  queueCollectionCardsJob,
  removeCards,
} from "../../lib/collection-card-bulk-actions";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { parseScanIds } from "./cards-query";

export const removeBulkCollectionCardsRoute = new Hono<AppEnv>().post(
  "/:guid/cards/remove-bulk",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const scanIds = parseScanIds(await c.req.json().catch(() => ({})));
    if (!scanIds) {
      return c.json({ success: false, message: "Invalid card ids." }, 400);
    }
    const action = { action: "remove" as const };
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (inBackground) {
        const queuedJob = await queueCollectionCardsJob(tx, c, jobs, { collectionGuid: guid, scanIds, action });
        if (queuedJob) return { queuedJob, afterCommit: () => {} };
      }
      const removed = await removeCards(tx, audit, { orgId, collectionGuid: guid, scanIds });
      await logBulkCardsActivity(audit, {
        action,
        collectionGuid: guid,
        targetName: null,
        count: removed.removedCount,
      });
      return { queuedJob: null as BulkJob | null, afterCommit: removed.afterCommit };
    });
    jobs.startAfterCommit();
    result.afterCommit();
    const data: BulkJobQueued | null = result.queuedJob ? { queuedJob: result.queuedJob } : null;
    return c.json({ success: true, data });
  },
);
