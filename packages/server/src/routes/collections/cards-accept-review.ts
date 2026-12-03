import { reviewAcceptRequestSchema, type BulkJob } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import { acceptCardsReview, queueCollectionCardsJob } from "../../lib/collection-card-bulk-actions";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const acceptReviewCollectionCardsRoute = new Hono<AppEnv>().post(
  "/:guid/cards/accept-review",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const parsed = reviewAcceptRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json({ success: false, message: "Invalid card ids." }, 400);
    }
    const { confirmScanIds, reviewScanIds } = parsed.data;
    const scanIds = [...confirmScanIds, ...reviewScanIds];
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (inBackground) {
        const queuedJob = await queueCollectionCardsJob(tx, c, jobs, {
          collectionGuid: guid,
          scanIds,
          action: { action: "acceptReview", confirmedCount: confirmScanIds.length },
        });
        if (queuedJob) {
          return { acceptedScanIds: scanIds, queuedJob, afterCommit: () => {} };
        }
      }
      const accepted = await acceptCardsReview(tx, audit, {
        orgId,
        collectionGuid: guid,
        confirmScanIds,
        reviewScanIds,
      });
      return { ...accepted, queuedJob: null as BulkJob | null };
    });
    jobs.startAfterCommit();
    result.afterCommit();
    const { acceptedScanIds, queuedJob } = result;
    return c.json({
      success: true,
      data: { acceptedScanIds, ...(queuedJob ? { queuedJob } : {}) },
    });
  },
);
