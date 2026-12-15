import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { ledRules } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { liveLedRuleOf } from "../led-rules/shared";
import { findClipId, loadSoundRules, soundRuleInputSchema } from "./shared";

export const editSoundRuleRoute = new Hono<AppEnv>().put(
  "/rules/:guid",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const input = soundRuleInputSchema.safeParse(await c.req.json());
    if (!input.success) {
      return c.json({ success: false, message: "Invalid sound rule." }, 400);
    }
    const result = await auditedQuery(c, async (tx, audit) => {
      const clipId = await findClipId(tx, orgId, input.data.clipGuid);
      if (clipId === undefined)
        return { success: false as const, message: "Clip not found." };
      const before = await tx.query.ledRules.findFirst({
        where: and(liveLedRuleOf(orgId, guid), eq(ledRules.trigger, "card")),
      });
      if (!before || before.gameId === null)
        return { success: false as const, message: "Rule not found." };
      const values = {
        name: input.data.name,
        isEnabled: input.data.isEnabled,
        rules: input.data.rules,
        soundClipId: clipId,
      };
      await tx
        .update(ledRules)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(ledRules.id, before.id));
      await audit.record({
        entityType: "ledRule",
        entityId: before.id,
        action: CONFIG_AUDIT_ACTIONS.ledRule.updated,
        before,
        after: values,
      });
      return {
        success: true as const,
        data: await loadSoundRules(tx, orgId, before.gameId),
      };
    });
    return c.json(result);
  },
);
