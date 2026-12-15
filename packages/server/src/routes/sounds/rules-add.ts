import { Hono } from "hono";
import { ledRules } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  ledRuleCreationLimitMessage,
  nextLedRulePosition,
  ruleOutputPlanLimitError,
} from "../led-rules/shared";
import {
  findClipId,
  findGameId,
  loadSoundRules,
  soundRuleInputSchema,
} from "./shared";

export const addSoundRuleRoute = new Hono<AppEnv>().post(
  "/rules",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req.json<{ gameGuid?: unknown }>();
    const input = soundRuleInputSchema.safeParse(body);
    if (!input.success || typeof body.gameGuid !== "string") {
      return c.json({ success: false, message: "Invalid sound rule." }, 400);
    }
    const gameGuid = body.gameGuid;
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = await findGameId(tx, gameGuid);
      if (gameId === null)
        return { success: false as const, message: "Game not found." };
      const clipId = await findClipId(tx, orgId, input.data.clipGuid);
      if (clipId === undefined)
        return { success: false as const, message: "Clip not found." };

      const creationLimitMessage = await ledRuleCreationLimitMessage(tx, orgId);
      const planLimitError = await ruleOutputPlanLimitError(tx, orgId, {
        addsLights: false,
        addsSound: true,
      });
      if (planLimitError) return planLimitError;
      if (creationLimitMessage) {
        return { success: false as const, message: creationLimitMessage };
      }

      const values = {
        name: input.data.name,
        isEnabled: input.data.isEnabled,
        trigger: "card",
        event: null,
        gameId,
        rules: input.data.rules,
        soundClipId: clipId,
        steps: [],
      };
      const [created] = await tx
        .insert(ledRules)
        .values({ ...values, position: await nextLedRulePosition(tx, orgId), orgId })
        .returning({ id: ledRules.id });
      await audit.record({
        entityType: "ledRule",
        entityId: created.id,
        action: CONFIG_AUDIT_ACTIONS.ledRule.created,
        after: values,
      });
      return {
        success: true as const,
        data: await loadSoundRules(tx, orgId, gameId),
      };
    });
    return c.json(result);
  },
);
