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
import { and, asc, count, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import type { Context } from "hono";
import { z } from "zod";
import type { Transaction } from "../../db";
import { games, ledRules, soundClips } from "../../db/schema";
import {
  HOURLY_CREATION_WINDOW,
  LED_RULE_CREATIONS_PER_HOUR,
  LED_RULES_PER_ORG_LIMIT,
  SOUND_RULES_PER_ORG_LIMIT,
} from "../../lib/constants/org-creation-limits";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { orgPlanLimit } from "../../lib/plan-config";
import { ledRuleLimitMessage, soundRuleLimitMessage } from "../../lib/plan-limit-messages";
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
    soundClipGuid: z.string().uuid().nullable().optional(),
    steps: z
      .array(
        z.object({
          leds: z.array(z.number().int().min(0).max(LED_RULE_PIXEL_COUNT - 1)).min(1).max(LED_RULE_PIXEL_COUNT),
          color: z.enum(LED_RULE_COLOR_KEYS),
          effect: z.enum(LED_RULE_EFFECTS),
          durationMs: z.number().int().min(LED_RULE_DURATION_MS_MIN).max(LED_RULE_DURATION_MS_MAX),
        }),
      )
      .max(LED_RULE_STEPS_MAX),
  })
  .refine((input) =>
    input.trigger === "event"
      ? input.event !== null
      : input.gameGuid !== null && (input.rules?.conditions.length ?? 0) > 0,
  )
  .refine((input) => ledRuleTotalDurationMs(input.steps) <= LED_RULE_TOTAL_DURATION_MS_MAX);

export type LedRuleRequest = z.infer<typeof ledRuleInputSchema>;

export const ledRuleHasLightsSql = sql`jsonb_array_length(${ledRules.steps}) > 0`;

export const ledRuleHasSoundSql = sql`(${ledRules.soundClipId} IS NOT NULL OR jsonb_array_length(${ledRules.steps}) = 0)`;

export async function isLedRulesEnabledFor(c: Context<AppEnv>) {
  return isFeatureEnabled("ledRules", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function isSoundAndLightRulesEnabledFor(c: Context<AppEnv>) {
  const options = { orgId: c.get("orgId"), isStaff: await isPlatformStaff(c.get("userId")) };
  return isFeatureEnabled("ledRules", options) && isFeatureEnabled("soundAndLightRules", options);
}

export async function requestIncludesSounds(c: Context<AppEnv>) {
  return c.req.query("sounds") === "1" && (await isSoundAndLightRulesEnabledFor(c));
}

export function toLedRuleValues(
  input: LedRuleRequest,
  gameId: number | null,
  soundClipId: number | null,
) {
  const isEvent = input.trigger === "event";
  return {
    name: input.name,
    isEnabled: input.isEnabled,
    trigger: input.trigger,
    event: isEvent ? input.event : null,
    gameId: isEvent ? null : gameId,
    rules: isEvent ? null : input.rules,
    soundClipId,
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
  { includeSounds }: { includeSounds: boolean },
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
      soundClipGuid: soundClips.guid,
    })
    .from(ledRules)
    .leftJoin(games, eq(games.id, ledRules.gameId))
    .leftJoin(
      soundClips,
      and(eq(soundClips.id, ledRules.soundClipId), eq(soundClips.isDeleted, false)),
    )
    .where(
      and(
        eq(ledRules.orgId, orgId),
        eq(ledRules.isDeleted, false),
        scope,
        includeSounds ? undefined : ledRuleHasLightsSql,
      ),
    )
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
    ...(includeSounds && { soundClipGuid: row.soundClipGuid }),
  }));
}

export async function ledRuleCreationLimitMessage(tx: Transaction, orgId: string) {
  return orgCreationLimitMessage(tx, {
    table: ledRules,
    orgIdColumn: ledRules.orgId,
    createdAtColumn: ledRules.createdAt,
    liveRowCondition: sql`${ledRules.isDeleted} = false`,
    lockName: "led-rules",
    orgId,
    maxLiveRows: LED_RULES_PER_ORG_LIMIT + SOUND_RULES_PER_ORG_LIMIT,
    maxRowsCreatedPerWindow: LED_RULE_CREATIONS_PER_HOUR,
    creationWindow: HOURLY_CREATION_WINDOW,
    pluralEntityName: "rules",
  });
}

async function countLiveRules(tx: Transaction, orgId: string, output: SQL) {
  const [{ total }] = await tx
    .select({ total: count() })
    .from(ledRules)
    .where(and(orgLiveLedRules(orgId), output));
  return total;
}

export async function ruleOutputPlanLimitError(
  tx: Transaction,
  orgId: string,
  outputs: { addsLights: boolean; addsSound: boolean },
) {
  if (outputs.addsLights) {
    const limit = await orgPlanLimit(tx, orgId, "ledRules");
    if (limit !== null && (await countLiveRules(tx, orgId, ledRuleHasLightsSql)) >= limit)
      return { success: false as const, message: ledRuleLimitMessage(limit), ledRuleLimitReached: true };
  }
  if (outputs.addsSound) {
    const limit = await orgPlanLimit(tx, orgId, "soundRules");
    if (limit !== null && (await countLiveRules(tx, orgId, ledRuleHasSoundSql)) >= limit)
      return { success: false as const, message: soundRuleLimitMessage(limit), soundRuleLimitReached: true };
  }
  return null;
}

export async function countLiveSoundRules(tx: Transaction, orgId: string) {
  return countLiveRules(tx, orgId, ledRuleHasSoundSql);
}

export async function reorderLedRulesWithinTheirSlots(
  tx: Transaction,
  orgId: string,
  guids: string[],
) {
  if (guids.length === 0) return;
  const rows = await tx
    .select({ guid: ledRules.guid, position: ledRules.position })
    .from(ledRules)
    .where(and(orgLiveLedRules(orgId), inArray(ledRules.guid, guids)));
  const known = new Set(rows.map((row) => row.guid));
  const ordered = guids.filter((guid) => known.has(guid));
  const slots = rows.map((row) => row.position).sort((a, b) => a - b);
  for (const [index, guid] of ordered.entries()) {
    await tx.update(ledRules).set({ position: slots[index] }).where(liveLedRuleOf(orgId, guid));
  }
}

export async function nextLedRulePosition(tx: Transaction, orgId: string) {
  const [{ last }] = await tx
    .select({ last: sql<number | null>`max(${ledRules.position})` })
    .from(ledRules)
    .where(orgLiveLedRules(orgId));
  return (last ?? -1) + 1;
}

export const liveLedRuleOf = (orgId: string, guid: string) =>
  and(eq(ledRules.guid, guid), eq(ledRules.orgId, orgId), eq(ledRules.isDeleted, false));

export const orgLiveLedRules = (orgId: string) =>
  and(eq(ledRules.orgId, orgId), eq(ledRules.isDeleted, false));
