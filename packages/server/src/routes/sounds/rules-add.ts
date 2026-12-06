import { and, count, eq, max, sql } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { soundRules } from "../../db/schema";
import {
  HOURLY_CREATION_WINDOW,
  SOUND_RULE_CREATIONS_PER_HOUR,
  SOUND_RULES_PER_ORG_LIMIT,
} from "../../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import {
  findClipId,
  findGameId,
  loadSoundRules,
  soundRuleInputSchema,
} from "./shared";
import { orgPlanLimit } from "../../lib/plan-config";
import { soundRuleLimitMessage } from "../../lib/plan-limit-messages";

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
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const gameId = await findGameId(tx, gameGuid);
      if (gameId === null)
        return { success: false as const, message: "Game not found." };
      const clipId = await findClipId(tx, orgId, input.data.clipGuid);
      if (clipId === undefined)
        return { success: false as const, message: "Clip not found." };

      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: soundRules,
        orgIdColumn: soundRules.orgId,
        createdAtColumn: soundRules.createdAt,
        liveRowCondition: sql`${soundRules.isDeleted} = false`,
        lockName: "sound-rules",
        orgId,
        maxLiveRows: SOUND_RULES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: SOUND_RULE_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "sound rules",
      });
      const limit = await orgPlanLimit(tx, orgId, "soundRules");
      if (limit !== null) {
        const [{ total }] = await tx
          .select({ total: count() })
          .from(soundRules)
          .where(
            and(eq(soundRules.orgId, orgId), eq(soundRules.isDeleted, false)),
          );
        if (total >= limit) {
          return {
            success: false as const,
            message: soundRuleLimitMessage(limit),
            soundRuleLimitReached: true,
          };
        }
      }
      if (creationLimitMessage) {
        return { success: false as const, message: creationLimitMessage };
      }

      const [{ last }] = await tx
        .select({ last: max(soundRules.position) })
        .from(soundRules)
        .where(
          and(
            eq(soundRules.orgId, orgId),
            eq(soundRules.gameId, gameId),
            eq(soundRules.isDeleted, false),
          ),
        );
      await tx.insert(soundRules).values({
        name: input.data.name,
        isEnabled: input.data.isEnabled,
        rules: input.data.rules,
        clipId,
        gameId,
        position: (last ?? -1) + 1,
        orgId,
      });
      return {
        success: true as const,
        data: await loadSoundRules(tx, orgId, gameId),
      };
    });
    return c.json(result);
  },
);
