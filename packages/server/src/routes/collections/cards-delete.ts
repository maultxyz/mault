import { and, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { logActivity } from "../../lib/activity-log";
import { collectionCards } from "../../db/schema";
import { keepCardsLeavingIntakes } from "../../lib/removed-cards";
import { deleteScanImages } from "../../lib/scan-images";
import { emitCollectionCardsChanged, emitToSession } from "../../lib/session-stream";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const deleteCollectionCardRoute = new Hono<AppEnv>().delete(
  "/:guid/cards/:scanId",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const { guid, scanId } = c.req.param();
    const result = await auditedQuery(c, async (tx, audit) => {
      await keepCardsLeavingIntakes(tx, audit, sql`cc.guid = ${scanId}::uuid`);
      const deleted = await tx
        .delete(collectionCards)
        .where(
          and(
            eq(collectionCards.guid, scanId),
            eq(collectionCards.orgId, orgId),
          ),
        )
        .returning({
          imageKey: collectionCards.capturedImageKey,
          backImageKey: collectionCards.capturedBackImageKey,
          name: sql<string>`${collectionCards.card} ->> 'name'`,
        });
      if (deleted.length > 0) {
        await logActivity(audit, {
          action: "card.deleted",
          summary: deleted[0].name,
          details: { scanId, collectionGuid: guid },
        });
      }
      return {
        success: true,
        data: null,
        imageKeys: deleted.flatMap((row) => [row.imageKey, row.backImageKey]),
      };
    });
    if (result.success) {
      deleteScanImages(result.imageKeys);
      emitToSession(orgId, guid, "card_removed", { scanId });
      emitCollectionCardsChanged(orgId, guid);
    }
    return c.json({ success: result.success, data: result.data });
  },
);
