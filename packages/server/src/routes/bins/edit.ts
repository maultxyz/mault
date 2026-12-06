import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { SET_DESCRIPTION_MAX_LENGTH } from "@magic-vault/shared";
import { authQuery } from "../../db";
import { binSets } from "../../db/schema";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { toBinSetName } from "../../lib/bin-set-limits";
import { binSetNameTaken, loadSets } from "./shared";

export const editBinSetRoute = new Hono<AppEnv>().put(
  "/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req.json<{ name?: unknown; description?: unknown }>();
    const name = toBinSetName(body.name);
    if (name === null) {
      return c.json({ success: false, message: "Invalid preset." }, 400);
    }
    const description =
      typeof body.description === "string"
        ? body.description.trim().slice(0, SET_DESCRIPTION_MAX_LENGTH)
        : undefined;
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const target = await tx.query.binSets.findFirst({
        where: (binSets, { eq, and }) =>
          and(
            eq(binSets.guid, guid),
            eq(binSets.orgId, orgId),
            eq(binSets.isDeleted, false),
          ),
        columns: { id: true, gameId: true },
      });
      if (!target) return { message: "Set not found.", success: false };
      if (await binSetNameTaken(tx, orgId, target.gameId, name, guid)) {
        return {
          success: false,
          message: `A set named "${name}" already exists.`,
          nameTaken: true,
        };
      }
      await tx
        .update(binSets)
        .set({
          name,
          ...(description !== undefined ? { description } : {}),
          updatedAt: new Date(),
        })
        .where(eq(binSets.id, target.id));
      return loadSets(tx, orgId);
    });
    return c.json(
      result,
      "nameTaken" in result && result.nameTaken ? 409 : 200,
    );
  },
);
