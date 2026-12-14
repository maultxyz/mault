import {
  isBusinessCardTag,
  isMarketplaceReleased,
  marketplaceByListedTag,
  setCardTagsRequestSchema,
  type BulkJob,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import { queueCollectionCardsJob, setCardsTags } from "../../lib/collection-card-bulk-actions";
import { BUSINESS_CARD_TAGS_NEED_BUSINESS_TOOLS } from "../../lib/constants/collections";
import { orgHasFeature } from "../../lib/plan-config";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { removeFromManapoolBeforeUntagging } from "../../lib/manapool/removal";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const setCollectionCardTagsRoute = new Hono<AppEnv>().post(
  "/:guid/cards/tags",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const parsed = setCardTagsRequestSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) {
      return c.json({ success: false, message: "Invalid card tags." }, 400);
    }
    const { scanIds, tags, enabled } = parsed.data;
    const usesListingTags = tags.some(isBusinessCardTag);
    const isStaff = usesListingTags && (await isPlatformStaff(c.get("userId")));
    const manapoolRemovalFailure = await removeFromManapoolBeforeUntagging(c, { scanIds, tags, enabled, isStaff });
    if (manapoolRemovalFailure) {
      return c.json({ success: false, message: manapoolRemovalFailure });
    }
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx, audit) => {
      if (
        usesListingTags &&
        !(
          isFeatureEnabled("marketplaceListings", { orgId, isStaff }) &&
          tags.every((tag) => {
            const marketplace = marketplaceByListedTag(tag);
            return !marketplace || isMarketplaceReleased(marketplace, resolvedFeatureFlags({ orgId, isStaff }));
          }) &&
          (await orgHasFeature(tx, orgId, "businessTools"))
        )
      ) {
        return null;
      }
      if (inBackground) {
        const queuedJob = await queueCollectionCardsJob(tx, c, jobs, {
          collectionGuid: guid,
          scanIds,
          action: { action: "tags", tags, enabled },
        });
        if (queuedJob) {
          return { changedScanIds: scanIds, queuedJob, afterCommit: () => {} };
        }
      }
      const tagged = await setCardsTags(tx, audit, { orgId, collectionGuid: guid, scanIds, tags, enabled });
      return { ...tagged, queuedJob: null as BulkJob | null };
    });
    if (!result) {
      return c.json({ success: false, message: BUSINESS_CARD_TAGS_NEED_BUSINESS_TOOLS }, 400);
    }
    jobs.startAfterCommit();
    result.afterCommit();
    const { changedScanIds, queuedJob } = result;
    return c.json({
      success: true,
      data: { changedScanIds, ...(queuedJob ? { queuedJob } : {}) },
    });
  },
);
