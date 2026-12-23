import { Hono } from "hono";
import { authQuery } from "../../db";
import { bins, binSets } from "../../db/schema";
import {
  binSetCreationLimitMessage,
  toBinSetName,
} from "../../lib/bin-set-limits";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  binSetNameTaken,
  loadSets,
  resolveGameId,
  activeBinSetWhere,
  resetPickList,
} from "./shared";

export const copyBinSetRoute = new Hono<AppEnv>().post(
  "/copies",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req.json<{
      name?: unknown;
      gameGuid?: string;
    }>();
    const { gameGuid } = body;
    const name = toBinSetName(body.name);
    if (name === null) {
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

      const active = await tx.query.binSets.findFirst({
        where: (t) => activeBinSetWhere(t, orgId, gameId),
        columns: { id: true, description: true },
        with: {
          bins: {
            where: (bin, { eq }) => eq(bin.isDeleted, false),
            columns: {
              binNumber: true,
              rules: true,
              isCatchAll: true,
              isOverride: true,
              overridePriority: true,
              lowMatchPercent: true,
              maxCopies: true,
              maxCopiesBy: true,
              maxCards: true,
              overflowBin: true,
              isDisabled: true,
              pickList: true,
              repackPriority: true,
              emptyIntoCollectionId: true,
            },
          },
        },
      });
      const activeBins = active?.bins ?? [];
      const [newBinSet] = await tx
        .insert(binSets)
        .values({
          name,
          description: active?.description ?? "",
          isActive: false,
          gameId,
          orgId,
        })
        .returning({ id: binSets.id });
      if (activeBins.length > 0) {
        await tx.insert(bins).values(
          activeBins.map((bin) => ({
            binNumber: bin.binNumber,
            rules: bin.rules,
            isCatchAll: bin.isCatchAll,
            isOverride: bin.isOverride,
            overridePriority: bin.overridePriority,
            lowMatchPercent: bin.lowMatchPercent,
            maxCopies: bin.maxCopies,
            maxCopiesBy: bin.maxCopiesBy,
            maxCards: bin.maxCards,
            overflowBin: bin.overflowBin,
            isDisabled: bin.isDisabled,
            pickList: resetPickList(bin.pickList),
            repackPriority: bin.repackPriority,
            emptyIntoCollectionId: bin.emptyIntoCollectionId,
            binSet: newBinSet.id,
            orgId,
          })),
        );
      }
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
