import { eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { authQuery, type Transaction } from "../../db";
import { ledRules } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { findGameId } from "../../lib/rule-groups";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { findClipId } from "../sounds/shared";
import {
  isLedRulesEnabledFor,
  ledRuleCreationLimitMessage,
  ledRuleInputSchema,
  liveLedRuleOf,
  loadLedRules,
  nextLedRulePosition,
  reorderLedRulesWithinTheirSlots,
  requestIncludesSounds,
  ruleOutputPlanLimitError,
  toLedRuleValues,
} from "./shared";

const NOT_FOUND = { success: false as const, message: "LED rules are not available." };
const INVALID = { success: false as const, message: "Invalid LED rule." };
const CLIP_NOT_FOUND = { success: false as const, message: "Clip not found." };
const NEEDS_OUTPUT = { success: false as const, message: "Pick a sound or turn on the lights." };

async function viewedGameId(
  tx: Transaction,
  c: Context<AppEnv>,
  fallbackGameId: number | null,
): Promise<number | null> {
  const viewedGameGuid = c.req.query("gameGuid");
  return viewedGameGuid ? findGameId(tx, viewedGameGuid) : fallbackGameId;
}

export const ledRulesRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg)
  .get("/", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json({ success: true, data: [] });
    const orgId = c.get("orgId");
    const gameGuid = c.req.query("gameGuid") ?? null;
    const includeSounds = await requestIncludesSounds(c);
    const cacheKey = `ledRules:${gameGuid ?? "events"}:${includeSounds ? "sounds" : "lights"}`;
    const rules = await readOrgSettingsResource(orgId, cacheKey, () =>
      authQuery(c.get("jwtClaims"), async (tx) =>
        loadLedRules(tx, orgId, gameGuid ? await findGameId(tx, gameGuid) : null, { includeSounds }),
      ),
    );
    return c.json({ success: true, data: rules });
  })
  .post("/", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const input = ledRuleInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const includeSounds = await requestIncludesSounds(c);
    const soundClipGuid = includeSounds ? (input.data.soundClipGuid ?? null) : null;
    if (input.data.steps.length === 0 && !soundClipGuid) return c.json(NEEDS_OUTPUT, 400);
    const orgId = c.get("orgId");
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = input.data.gameGuid ? await findGameId(tx, input.data.gameGuid) : null;
      if (input.data.trigger === "card" && gameId === null)
        return { success: false as const, message: "Game not found." };
      const soundClipId = await findClipId(tx, orgId, soundClipGuid);
      if (soundClipId === undefined) return CLIP_NOT_FOUND;
      const creationLimitMessage = await ledRuleCreationLimitMessage(tx, orgId);
      const planLimitError = await ruleOutputPlanLimitError(tx, orgId, {
        addsLights: input.data.steps.length > 0,
        addsSound: soundClipId !== null,
      });
      if (planLimitError) return planLimitError;
      if (creationLimitMessage) return { success: false as const, message: creationLimitMessage };
      const values = toLedRuleValues(input.data, gameId, soundClipId);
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
        data: await loadLedRules(tx, orgId, await viewedGameId(tx, c, gameId), { includeSounds }),
      };
    });
    return c.json(result);
  })
  .put("/order", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const body = await c.req.json<{ gameGuid?: unknown; guids?: unknown }>().catch(() => ({}) as Record<string, unknown>);
    const guids = body.guids;
    const gameGuid = typeof body.gameGuid === "string" ? body.gameGuid : null;
    if (!Array.isArray(guids) || !guids.every((guid) => typeof guid === "string"))
      return c.json({ success: false, message: "Invalid order." }, 400);
    const orgId = c.get("orgId");
    const includeSounds = await requestIncludesSounds(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = gameGuid ? await findGameId(tx, gameGuid) : null;
      await reorderLedRulesWithinTheirSlots(tx, orgId, guids as string[]);
      await audit.record({
        entityType: "ledRule",
        entityId: gameGuid ?? "events",
        action: CONFIG_AUDIT_ACTIONS.ledRule.reordered,
        after: guids,
      });
      return { success: true as const, data: await loadLedRules(tx, orgId, gameId, { includeSounds }) };
    });
    return c.json(result);
  })
  .put("/:guid", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const input = ledRuleInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const includeSounds = await requestIncludesSounds(c);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = input.data.gameGuid ? await findGameId(tx, input.data.gameGuid) : null;
      if (input.data.trigger === "card" && gameId === null)
        return { success: false as const, message: "Game not found." };
      const before = await tx.query.ledRules.findFirst({ where: liveLedRuleOf(orgId, guid) });
      if (!before) return { success: false as const, message: "Rule not found." };
      const keepsSound = !includeSounds || input.data.soundClipGuid === undefined;
      const soundClipId = keepsSound
        ? before.soundClipId
        : await findClipId(tx, orgId, input.data.soundClipGuid ?? null);
      if (soundClipId === undefined) return CLIP_NOT_FOUND;
      if (input.data.steps.length === 0 && soundClipId === null) return NEEDS_OUTPUT;
      const hadLights = (before.steps as unknown[]).length > 0;
      const planLimitError = await ruleOutputPlanLimitError(tx, orgId, {
        addsLights: !hadLights && input.data.steps.length > 0,
        addsSound: before.soundClipId === null && hadLights && soundClipId !== null,
      });
      if (planLimitError) return planLimitError;
      const values = toLedRuleValues(input.data, gameId, soundClipId);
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
        data: await loadLedRules(tx, orgId, await viewedGameId(tx, c, gameId ?? before.gameId), {
          includeSounds,
        }),
      };
    });
    return c.json(result);
  })
  .delete("/:guid", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const includeSounds = await requestIncludesSounds(c);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await auditedQuery(c, async (tx, audit) => {
      const before = await tx.query.ledRules.findFirst({ where: liveLedRuleOf(orgId, guid) });
      if (!before) return { success: false as const, message: "Rule not found." };
      const keepsSound = !includeSounds && before.soundClipId !== null;
      await tx
        .update(ledRules)
        .set(keepsSound ? { steps: [], updatedAt: new Date() } : { isDeleted: true, updatedAt: new Date() })
        .where(eq(ledRules.id, before.id));
      await audit.record({
        entityType: "ledRule",
        entityId: before.id,
        action: keepsSound ? CONFIG_AUDIT_ACTIONS.ledRule.updated : CONFIG_AUDIT_ACTIONS.ledRule.deleted,
        before: keepsSound ? before : { name: before.name },
        ...(keepsSound && { after: { steps: [] } }),
      });
      return {
        success: true as const,
        data: await loadLedRules(tx, orgId, await viewedGameId(tx, c, before.gameId), { includeSounds }),
      };
    });
    return c.json(result);
  });
