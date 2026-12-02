import {
  LED_RULE_COLOR_KEYS,
  LED_RULE_DURATION_MS_MAX,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_EFFECTS,
  LED_RULE_EVENTS,
  LED_RULE_NAME_MAX_LENGTH,
  LED_RULE_PIXEL_COUNT,
  LED_RULE_STEPS_MAX,
  LED_RULE_TOTAL_DURATION_MS_MAX,
  LED_RULE_TRIGGERS,
  ledRuleTotalDurationMs,
  type BinRuleGroup,
  type LedRule,
  type LedRuleEvent,
  type LedRuleStep,
  type LedRuleTrigger,
} from "@magic-vault/shared";
import { and, asc, eq, or, type SQL } from "drizzle-orm";
import type { Context } from "hono";
import { z } from "zod";
import type { Transaction } from "../../db";
import { games, ledRules } from "../../db/schema";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { ruleGroupSchema } from "../../lib/rule-groups";
import { isPlatformStaff, type AppEnv } from "../../middleware/auth";

export const ledRuleInputSchema = z
  .object({
    name: z.string().trim().min(1).max(LED_RULE_NAME_MAX_LENGTH),
    isEnabled: z.boolean(),
    trigger: z.enum(LED_RULE_TRIGGERS),
    gameGuid: z.string().uuid().nullable(),
    event: z.enum(LED_RULE_EVENTS).nullable(),
    rules: ruleGroupSchema.nullable(),
    steps: z
      .array(
        z.object({
          leds: z.array(z.number().int().min(0).max(LED_RULE_PIXEL_COUNT - 1)).min(1).max(LED_RULE_PIXEL_COUNT),
          color: z.enum(LED_RULE_COLOR_KEYS),
          effect: z.enum(LED_RULE_EFFECTS),
          durationMs: z.number().int().min(LED_RULE_DURATION_MS_MIN).max(LED_RULE_DURATION_MS_MAX),
        }),
      )
      .min(1)
      .max(LED_RULE_STEPS_MAX),
  })
  .refine((input) =>
    input.trigger === "event"
      ? input.event !== null
      : input.gameGuid !== null && (input.rules?.conditions.length ?? 0) > 0,
  )
  .refine((input) => ledRuleTotalDurationMs(input.steps) <= LED_RULE_TOTAL_DURATION_MS_MAX);

export async function isLedRulesEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("ledRules", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export function toLedRuleValues(input: z.infer<typeof ledRuleInputSchema>, gameId: number | null) {
  const isEvent = input.trigger === "event";
  return {
    name: input.name,
    isEnabled: input.isEnabled,
    trigger: input.trigger,
    event: isEvent ? input.event : null,
    gameId: isEvent ? null : gameId,
    rules: isEvent ? null : input.rules,
    steps: input.steps.map((step) => ({
      leds: [...new Set(step.leds)].sort((a, b) => a - b),
      color: step.color,
      effect: step.effect,
      durationMs: step.durationMs,
    })),
  };
}

export async function loadLedRules(
  tx: Transaction,
  orgId: string,
  gameId: number | null,
): Promise<LedRule[]> {
  const scope: SQL | undefined =
    gameId === null
      ? eq(ledRules.trigger, "event")
      : or(eq(ledRules.trigger, "event"), eq(ledRules.gameId, gameId));
  const rows = await tx
    .select({
      guid: ledRules.guid,
      name: ledRules.name,
      position: ledRules.position,
      isEnabled: ledRules.isEnabled,
      trigger: ledRules.trigger,
      gameGuid: games.guid,
      event: ledRules.event,
      rules: ledRules.rules,
      steps: ledRules.steps,
    })
    .from(ledRules)
    .leftJoin(games, eq(games.id, ledRules.gameId))
    .where(and(eq(ledRules.orgId, orgId), eq(ledRules.isDeleted, false), scope))
    .orderBy(asc(ledRules.position), asc(ledRules.id));
  return rows.map((row) => ({
    guid: row.guid!,
    name: row.name,
    position: row.position,
    isEnabled: row.isEnabled,
    trigger: row.trigger as LedRuleTrigger,
    gameGuid: row.gameGuid,
    event: row.event as LedRuleEvent | null,
    rules: row.rules as BinRuleGroup | null,
    steps: row.steps as LedRuleStep[],
  }));
}

export const liveLedRuleOf = (orgId: string, guid: string) =>
  and(eq(ledRules.guid, guid), eq(ledRules.orgId, orgId), eq(ledRules.isDeleted, false));

export const orgLiveLedRules = (orgId: string) =>
  and(eq(ledRules.orgId, orgId), eq(ledRules.isDeleted, false));
