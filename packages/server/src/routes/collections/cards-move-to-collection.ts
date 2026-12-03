import type { BulkJob, BulkJobQueued, MoveCardsToCollectionResult } from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import { collections } from "../../db/schema";
import {
  logBulkCardsActivity,
  moveCardsToCollection,
  queueCollectionCardsJob,
} from "../../lib/collection-card-bulk-actions";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { parseScanIds } from "./cards-query";

export const moveCollectionCardsToCollectionRoute = new Hono<AppEnv>().post(
  "/:guid/cards/move-to-collection",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const sourceGuid = c.req.param("guid");
    const body = await c.req.json().catch(() => ({}));
    const scanIds = parseScanIds(body);
    const targetCollectionGuid =
      typeof body.targetCollectionGuid === "string" ? body.targetCollectionGuid : null;
    if (!scanIds || !targetCollectionGuid) {
      return c.json({ success: false, message: "Invalid request." }, 400);
    }
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      const findCollection = (guid: string) =>
        tx.query.collections.findFirst({
          where: and(
            eq(collections.guid, guid),
            eq(collections.orgId, orgId),
            eq(collections.isDeleted, false),
          ),
          columns: { id: true, guid: true, gameId: true, name: true },
        });
      const source = await findCollection(sourceGuid);
      const target = await findCollection(targetCollectionGuid);
      if (!source || !target || source.id === target.id) {
        return { errorMessage: "Collection not found." };
      }
      if (source.gameId !== target.gameId) {
        return { errorMessage: "Choose a collection for the same game." };
      }
      const action = {
        action: "move" as const,
        sourceCollectionId: source.id,
        targetCollectionId: target.id,
        targetCollectionGuid: target.guid!,
      };
      if (inBackground) {
        const queuedJob = await queueCollectionCardsJob(tx, c, jobs, {
          collectionGuid: sourceGuid,
          scanIds,
          action,
          targetGuid: target.guid,
          targetName: target.name,
        });
        if (queuedJob) {
          return { errorMessage: null, moved: scanIds.length, queuedJob, afterCommit: () => {} };
        }
      }
      const moved = await moveCardsToCollection(tx, audit, {
        orgId,
        sourceCollectionGuid: sourceGuid,
        sourceCollectionId: source.id,
        targetCollectionId: target.id,
        scanIds,
      });
      await logBulkCardsActivity(audit, {
        action,
        collectionGuid: source.guid!,
        targetName: target.name,
        count: moved.movedScanIds.length,
      });
      return {
        errorMessage: null,
        moved: moved.movedScanIds.length,
        queuedJob: null as BulkJob | null,
        afterCommit: moved.afterCommit,
      };
    });
    if (result.errorMessage !== null) {
      return c.json({ success: false, message: result.errorMessage }, 400);
    }
    jobs.startAfterCommit();
    result.afterCommit();
    const data: MoveCardsToCollectionResult & BulkJobQueued = {
      moved: result.moved,
      ...(result.queuedJob ? { queuedJob: result.queuedJob } : {}),
    };
    return c.json({ success: true, data });
  },
);
