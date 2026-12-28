import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { binSets } from "../../db/schema";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { activateScanPreset } from "../../lib/scan-targets";
import { loadSets, shownBinSetQuery } from "./shared";

export const deleteBinSetRoute = new Hono<AppEnv>().delete(
  "/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const target = await tx.query.binSets.findFirst({
        where: (binSets, { eq, and }) =>
          and(
            eq(binSets.guid, guid),
            eq(binSets.orgId, orgId),
            eq(binSets.isDeleted, false),
          ),
        columns: { id: true, gameId: true, isActive: true },
      });
      if (!target) return { message: "Set not found.", success: false };
      await tx
        .update(binSets)
        .set({ isDeleted: true, isActive: false })
        .where(eq(binSets.id, target.id));
      if (target.isActive) {
        const nextPreset = await tx.query.binSets.findFirst({
          ...shownBinSetQuery(orgId, target.gameId),
          columns: { guid: true },
        });
        if (nextPreset?.guid) await activateScanPreset(tx, orgId, nextPreset.guid);
      }
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
