import {
  cardTagChanges,
  isBusinessCardTag,
  setCardTagsRequestSchema,
  type CardTagsChangedEvent,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withCardAudit } from "../../lib/audit/card-changes";
import { collectionCards } from "../../db/schema";
import { BUSINESS_CARD_TAGS_NEED_BUSINESS_TOOLS } from "../../lib/constants/collections";
import { marketplaceListedTagsSql } from "../../lib/marketplace-listings";
import { orgHasFeature } from "../../lib/plan-config";
import { setScansCorrected } from "../../lib/scan-stats";
import { emitCollectionCardsChanged, emitToSession } from "../../lib/session-stream";
import { uuidArraySql } from "../../lib/sql-arrays";
import { isFeatureEnabled } from "../../lib/feature-flags";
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
    const changes = cardTagChanges(tags, enabled);
    const usesListingTags = tags.some(isBusinessCardTag);
    const isStaff = usesListingTags && (await isPlatformStaff(c.get("userId")));
    const changedScanIds = await auditedQuery(c, async (tx, audit) => {
      if (
        usesListingTags &&
        !(
          isFeatureEnabled("marketplaceListings", { orgId, isStaff }) &&
          (await orgHasFeature(tx, orgId, "businessTools"))
        )
      ) {
        return null;
      }
      const taggedCardsWhere = and(
        sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
        eq(collectionCards.orgId, orgId),
      )!;
      const rows = await withCardAudit(tx, audit, { where: taggedCardsWhere }, () =>
        tx
        .update(collectionCards)
        .set({
          isDownloaded: changes.isDownloaded,
          isReviewed: changes.reviewed,
          isAutoReviewed: changes.autoReviewed,
          isCorrected: changes.corrected,
          lowConfidenceMatch: changes.lowConfidenceMatch,
          readyToListAt:
            changes.isReadyToList === undefined
              ? undefined
              : changes.isReadyToList
                ? sql`COALESCE(${collectionCards.readyToListAt}, now())`
                : null,
          marketplaceListings: marketplaceListedTagsSql(
            sql`${collectionCards.marketplaceListings}`,
            tags,
            enabled,
            new Date(),
          ),
        })
        .where(taggedCardsWhere)
        .returning({ scanId: collectionCards.guid }),
      );
      return rows.map((row) => row.scanId!);
    });
    if (!changedScanIds) {
      return c.json({ success: false, message: BUSINESS_CARD_TAGS_NEED_BUSINESS_TOOLS }, 400);
    }
    if (changedScanIds.length > 0) {
      if (changes.corrected !== undefined) {
        void setScansCorrected(orgId, changedScanIds, changes.corrected);
      }
      const event: CardTagsChangedEvent = {
        scanIds: changedScanIds,
        tags,
        enabled,
      };
      emitToSession(orgId, guid, "cards_tags_changed", event);
      emitCollectionCardsChanged(orgId, guid);
    }
    return c.json({ success: true, data: { changedScanIds } });
  },
);
