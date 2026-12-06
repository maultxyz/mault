import { count, eq, max, sql } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { ledRules } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../../lib/constants/audit";
import {
  HOURLY_CREATION_WINDOW,
  LED_RULE_CREATIONS_PER_HOUR,
  LED_RULES_PER_ORG_LIMIT,
} from "../../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { readOrgSettingsResource } from "../../lib/org-resource-read-cache";
import { orgPlanLimit } from "../../lib/plan-config";
import { ledRuleLimitMessage } from "../../lib/plan-limit-messages";
import { findGameId } from "../../lib/rule-groups";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  isLedRulesEnabledFor,
  ledRuleInputSchema,
  liveLedRuleOf,
  loadLedRules,
  orgLiveLedRules,
  toLedRuleValues,
} from "./shared";

const NOT_FOUND = { success: false as const, message: "LED rules are not available." };
const INVALID = { success: false as const, message: "Invalid LED rule." };

export const ledRulesRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg)
  .get("/", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json({ success: true, data: [] });
    const orgId = c.get("orgId");
    const gameGuid = c.req.query("gameGuid") ?? null;
    const rules = await readOrgSettingsResource(orgId, `ledRules:${gameGuid ?? "events"}`, () =>
      authQuery(c.get("jwtClaims"), async (tx) =>
        loadLedRules(tx, orgId, gameGuid ? await findGameId(tx, gameGuid) : null),
      ),
    );
    return c.json({ success: true, data: rules });
  })
  .post("/", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const input = ledRuleInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const orgId = c.get("orgId");
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = input.data.gameGuid ? await findGameId(tx, input.data.gameGuid) : null;
      if (input.data.trigger === "card" && gameId === null)
        return { success: false as const, message: "Game not found." };
      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: ledRules,
        orgIdColumn: ledRules.orgId,
        createdAtColumn: ledRules.createdAt,
        liveRowCondition: sql`${ledRules.isDeleted} = false`,
        lockName: "led-rules",
        orgId,
        maxLiveRows: LED_RULES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: LED_RULE_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "LED rules",
      });
      const limit = await orgPlanLimit(tx, orgId, "ledRules");
      if (limit !== null) {
        const [{ total }] = await tx.select({ total: count() }).from(ledRules).where(orgLiveLedRules(orgId));
        if (total >= limit)
          return {
            success: false as const,
            message: ledRuleLimitMessage(limit),
            ledRuleLimitReached: true,
          };
      }
      if (creationLimitMessage) return { success: false as const, message: creationLimitMessage };
      const [{ last }] = await tx
        .select({ last: max(ledRules.position) })
        .from(ledRules)
        .where(orgLiveLedRules(orgId));
      const values = toLedRuleValues(input.data, gameId);
      const [created] = await tx
        .insert(ledRules)
        .values({ ...values, position: (last ?? -1) + 1, orgId })
        .returning({ id: ledRules.id });
      await audit.record({
        entityType: "ledRule",
        entityId: created.id,
        action: CONFIG_AUDIT_ACTIONS.ledRule.created,
        after: values,
      });
      return { success: true as const, data: await loadLedRules(tx, orgId, gameId) };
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
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = gameGuid ? await findGameId(tx, gameGuid) : null;
      for (const [position, guid] of (guids as string[]).entries()) {
        await tx.update(ledRules).set({ position }).where(liveLedRuleOf(orgId, guid));
      }
      await audit.record({
        entityType: "ledRule",
        entityId: gameGuid ?? "events",
        action: CONFIG_AUDIT_ACTIONS.ledRule.reordered,
        after: guids,
      });
      return { success: true as const, data: await loadLedRules(tx, orgId, gameId) };
    });
    return c.json(result);
  })
  .put("/:guid", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const input = ledRuleInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await auditedQuery(c, async (tx, audit) => {
      const gameId = input.data.gameGuid ? await findGameId(tx, input.data.gameGuid) : null;
      if (input.data.trigger === "card" && gameId === null)
        return { success: false as const, message: "Game not found." };
      const before = await tx.query.ledRules.findFirst({ where: liveLedRuleOf(orgId, guid) });
      if (!before) return { success: false as const, message: "Rule not found." };
      const values = toLedRuleValues(input.data, gameId);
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
      return { success: true as const, data: await loadLedRules(tx, orgId, gameId ?? before.gameId) };
    });
    return c.json(result);
  })
  .delete("/:guid", async (c) => {
    if (!(await isLedRulesEnabledFor(c))) return c.json(NOT_FOUND, 404);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const result = await auditedQuery(c, async (tx, audit) => {
      const [deleted] = await tx
        .update(ledRules)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(liveLedRuleOf(orgId, guid))
        .returning({ id: ledRules.id, gameId: ledRules.gameId, name: ledRules.name });
      if (!deleted) return { success: false as const, message: "Rule not found." };
      await audit.record({
        entityType: "ledRule",
        entityId: deleted.id,
        action: CONFIG_AUDIT_ACTIONS.ledRule.deleted,
        before: { name: deleted.name },
      });
      return { success: true as const, data: await loadLedRules(tx, orgId, deleted.gameId) };
    });
    return c.json(result);
  });
