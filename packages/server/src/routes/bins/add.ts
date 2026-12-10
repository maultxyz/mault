import type { DefaultBinInit } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { binSets } from "../../db/schema";
import {
  areValidInitialBins,
  binSetCreationLimitMessage,
  toBinSetName,
} from "../../lib/bin-set-limits";
import { deactivatePresetWorkflows } from "../../lib/preset-workflows";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  binSetNameTaken,
  insertPresetWithEmptyBins,
  loadSets,
  resolveGameId,
  activeBinSetWhere,
} from "./shared";

export const addBinSetRoute = new Hono<AppEnv>().post(
  "/",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req.json<{
      name?: unknown;
      initialBins?: DefaultBinInit[];
      gameGuid?: string;
    }>();
    const { initialBins, gameGuid } = body;
    const name = toBinSetName(body.name);
    if (name === null || !areValidInitialBins(initialBins)) {
      return c.json({ success: false, message: "Invalid preset." }, 400);
    }
    const nameTaken = await authQuery(c.get("jwtClaims"), async (tx) =>
      binSetNameTaken(tx, orgId, await resolveGameId(tx, gameGuid), name),
    );
    if (nameTaken) {
      return c.json(
        {
          success: false,
          message: `A set named "${name}" already exists.`,
        },
        409,
      );
    }

    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const limitMessage = await binSetCreationLimitMessage(tx, orgId);
      if (limitMessage) return { success: false, message: limitMessage };
      const gameId = await resolveGameId(tx, gameGuid);

      await tx
        .update(binSets)
        .set({ isActive: false })
        .where(activeBinSetWhere(binSets, orgId, gameId));
      await deactivatePresetWorkflows(tx, orgId, gameId);

      await insertPresetWithEmptyBins(tx, {
        orgId,
        gameId,
        name,
        initialBins: Array.isArray(initialBins) ? initialBins : undefined,
      });
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
