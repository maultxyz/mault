import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { ledRules } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { liveLedRuleOf } from "../led-rules/shared";
import { loadSoundRules } from "./shared";

export const deleteSoundRuleRoute = new Hono<AppEnv>().delete(
  "/rules/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const rules = await auditedQuery(c, async (tx, audit) => {
      const before = await tx.query.ledRules.findFirst({
        where: and(liveLedRuleOf(orgId, guid), eq(ledRules.trigger, "card")),
      });
      if (!before || before.gameId === null) return [];
      const keepsLights = (before.steps as unknown[]).length > 0;
      await tx
        .update(ledRules)
        .set(
          keepsLights
            ? { soundClipId: null, updatedAt: new Date() }
            : { isDeleted: true, updatedAt: new Date() },
        )
        .where(eq(ledRules.id, before.id));
      await audit.record({
        entityType: "ledRule",
        entityId: before.id,
        action: keepsLights
          ? CONFIG_AUDIT_ACTIONS.ledRule.updated
          : CONFIG_AUDIT_ACTIONS.ledRule.deleted,
        before: keepsLights ? before : { name: before.name },
        ...(keepsLights && { after: { soundClipId: null } }),
      });
      return loadSoundRules(tx, orgId, before.gameId);
    });
    return c.json({ success: true, data: rules });
  },
);
