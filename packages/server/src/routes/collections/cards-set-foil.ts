import { type BulkJobQueued } from "@magic-vault/shared";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import {
  BulkJobStarter,
  isLargeBulkAction,
  runsLargeBulkActionsInBackground,
} from "../../lib/bulk-jobs/queue";
import { resolveGameKeyAndLang } from "../../lib/card-search/resolve";
import { queueCollectionCardsJob, setCardsFoil } from "../../lib/collection-card-bulk-actions";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { parseScanIds } from "./cards-query";

export const setCollectionCardsFoilTypeRoute = new Hono<AppEnv>().post(
  "/:guid/cards/foil",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req.json().catch(() => ({}));
    const scanIds = parseScanIds(body);
    const foilType: unknown = body.foilType;
    const isValidFoilType =
      foilType === null || (typeof foilType === "string" && foilType.trim() !== "");
    if (!isValidFoilType || !scanIds) {
      return c.json({ success: false, message: "Invalid foil type." }, 400);
    }
    if (scanIds.length === 0) return c.json({ success: true, data: null });
    const scope = await resolveGameKeyAndLang(c.get("jwtClaims"), guid);
    const inBackground =
      isLargeBulkAction(scanIds.length) && (await runsLargeBulkActionsInBackground(c));
    const jobs = new BulkJobStarter();
    const { queuedJob, afterCommit } = await auditedQuery(c, async (tx, audit) => {
      if (inBackground) {
        const queued = await queueCollectionCardsJob(tx, c, jobs, {
          collectionGuid: guid,
          scanIds,
          action: { action: "foil", foilType, scope },
        });
        if (queued) return { queuedJob: queued, afterCommit: () => {} };
      }
      const after = await setCardsFoil(tx, audit, { orgId, collectionGuid: guid, scanIds, foilType, scope });
      return { queuedJob: null, afterCommit: after };
    });
    jobs.startAfterCommit();
    afterCommit();
    const data: BulkJobQueued | null = queuedJob ? { queuedJob } : null;
    return c.json({ success: true, data });
  },
);
