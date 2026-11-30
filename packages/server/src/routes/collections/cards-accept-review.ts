import {
  reviewAcceptRequestSchema,
  type CardsReviewedEvent,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import type { Transaction } from "../../db";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withCardAudit } from "../../lib/audit/card-changes";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import { collectionCards } from "../../db/schema";
import { emitCollectionCardsChanged, emitToSession } from "../../lib/session-stream";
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
    const acceptScanIds = async (
      tx: Transaction,
      audit: AuditRecorder,
      scanIds: string[],
      confirmed: boolean,
    ) => {
      if (scanIds.length === 0) return [];
      const acceptedCardsWhere = and(
        inArray(collectionCards.guid, scanIds),
        eq(collectionCards.orgId, orgId),
      )!;
      const rows = await withCardAudit(tx, audit, { where: acceptedCardsWhere }, () =>
        tx
          .update(collectionCards)
          .set({
            isReviewed: true,
            isAutoReviewed: false,
            lowConfidenceMatch: false,
            ...(confirmed ? { isCorrected: true } : {}),
          })
          .where(acceptedCardsWhere)
          .returning({ scanId: collectionCards.guid }),
      );
      return rows.map((row) => row.scanId);
    };
    const { confirmedScanIds, reviewedScanIds } = await auditedQuery(
      c,
      async (tx, audit) => ({
        confirmedScanIds: await acceptScanIds(tx, audit, confirmScanIds, true),
        reviewedScanIds: await acceptScanIds(tx, audit, reviewScanIds, false),
      }),
    );
    if (confirmedScanIds.length + reviewedScanIds.length > 0) {
      const event: CardsReviewedEvent = { confirmedScanIds, reviewedScanIds };
      emitToSession(orgId, guid, "cards_reviewed", event);
      emitCollectionCardsChanged(orgId, guid);
    }
    return c.json({
      success: true,
      data: { acceptedScanIds: [...confirmedScanIds, ...reviewedScanIds] },
    });
  },
);
