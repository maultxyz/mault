import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { reorderLedRulesWithinTheirSlots } from "../led-rules/shared";
import { findGameId, loadSoundRules } from "./shared";

export const orderSoundRulesRoute = new Hono<AppEnv>().put(
  "/rules/order",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const { gameGuid, guids } = await c.req.json<{
      gameGuid?: unknown;
      guids?: unknown;
    }>();
    if (
      typeof gameGuid !== "string" ||
      !Array.isArray(guids) ||
      !guids.every((g) => typeof g === "string")
    ) {
      return c.json({ success: false, message: "Invalid order." }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = await findGameId(tx, gameGuid);
      if (gameId === null)
        return { success: false as const, message: "Game not found." };
      const soundRuleGuids = new Set(
        (await loadSoundRules(tx, orgId, gameId)).map((rule) => rule.guid),
      );
      await reorderLedRulesWithinTheirSlots(
        tx,
        orgId,
        (guids as string[]).filter((guid) => soundRuleGuids.has(guid)),
      );
      await audit.record({
        entityType: "ledRule",
        entityId: gameGuid,
        action: CONFIG_AUDIT_ACTIONS.ledRule.reordered,
        after: guids,
      });
      return {
        success: true as const,
        data: await loadSoundRules(tx, orgId, gameId),
      };
    });
    return c.json(result);
  },
);
