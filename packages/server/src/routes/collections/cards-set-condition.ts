import { resolveCardConditionWrite, type BulkJobQueued } from "@magic-vault/shared";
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
  setCardsCondition,
} from "../../lib/collection-card-bulk-actions";
import { requestAcceptsCardmarketConditions } from "../../lib/condition-scale";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { parseScanIds } from "./cards-query";

export const setCollectionCardsConditionRoute = new Hono<AppEnv>().post(
  "/:guid/cards/condition",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req.json().catch(() => ({}));
    const scanIds = parseScanIds(body);
    const acceptsCardmarketConditions = await requestAcceptsCardmarketConditions(c);
    const clearsCardmarketConditionsOnly =
      acceptsCardmarketConditions && body.condition === undefined && body.cardmarketCondition === null;
    const resolved = clearsCardmarketConditionsOnly
      ? { cardmarketCondition: null }
      : resolveCardConditionWrite(
          { condition: body.condition, cardmarketCondition: body.cardmarketCondition ?? null },
          null,
          acceptsCardmarketConditions,
        );
    if (!resolved || !scanIds) {
      return c.json({ success: false, message: "Invalid condition." }, 400);
    }
    if (scanIds.length === 0) return c.json({ success: true, data: null });
    const keepsMatchingCardmarketConditions =
      "condition" in resolved && (!acceptsCardmarketConditions || body.cardmarketCondition === undefined);
    const fields = keepsMatchingCardmarketConditions ? { condition: resolved.condition } : resolved;
    const action = { action: "condition" as const, ...fields };
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const { queuedJob, afterCommit } = await auditedQuery(c, async (tx, audit) => {
      if (inBackground) {
        const queued = await queueCollectionCardsJob(tx, c, jobs, { collectionGuid: guid, scanIds, action });
        if (queued) return { queuedJob: queued, afterCommit: () => {} };
      }
      const after = await setCardsCondition(tx, audit, { orgId, collectionGuid: guid, scanIds, ...fields });
      await logBulkCardsActivity(audit, { action, collectionGuid: guid, targetName: null, count: scanIds.length });
      return { queuedJob: null, afterCommit: after };
    });
    jobs.startAfterCommit();
    afterCommit();
    const data: BulkJobQueued | null = queuedJob ? { queuedJob } : null;
    return c.json({ success: true, data });
  },
);
