import { NOTIFICATION_RULES_PER_ORG_LIMIT } from "@magic-vault/shared";
import { and, count, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { notificationRules } from "../../db/schema";
import { DISCORD_CHANNEL_EDITOR_ROLES } from "../../lib/constants/discord";
import {
  HOURLY_CREATION_WINDOW,
  NOTIFICATION_RULE_CREATIONS_PER_HOUR,
} from "../../lib/constants/org-creation-limits";
import { loadNotificationRules } from "../../lib/notification-rules";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";
import { findGameId } from "../../lib/rule-groups";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { checkRuleTargets, notificationRuleInputSchema } from "./shared";
import { orgPlanLimit } from "../../lib/plan-config";
import { notificationRuleLimitMessage } from "../../lib/plan-limit-messages";

export const addNotificationRuleRoute = new Hono<AppEnv>().post(
  "/discord/rules",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    if (!DISCORD_CHANNEL_EDITOR_ROLES.includes(c.get("orgRole"))) {
      return c.json({
        success: false,
        message: "Only organization owners and admins can add notification rules.",
      });
    }
    const body = await c.req.json<{ gameGuid?: unknown }>();
    const input = notificationRuleInputSchema.safeParse(body);
    if (!input.success || typeof body.gameGuid !== "string") {
      return c.json(
        { success: false, message: "Invalid notification rule." },
        400,
      );
    }
    const gameGuid = body.gameGuid;
    const targetError = await checkRuleTargets(
      orgId,
      input.data.channelId,
      input.data.roleId,
    );
    if (targetError) return c.json({ success: false, message: targetError });

    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const gameId = await findGameId(tx, gameGuid);
      if (gameId === null)
        return { success: false as const, message: "Game not found." };

      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: notificationRules,
        orgIdColumn: notificationRules.orgId,
        createdAtColumn: notificationRules.createdAt,
        liveRowCondition: sql`${notificationRules.isDeleted} = false`,
        lockName: "notification-rules",
        orgId,
        maxLiveRows: NOTIFICATION_RULES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: NOTIFICATION_RULE_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "notification rules",
      });
      const [{ total }] = await tx
        .select({ total: count() })
        .from(notificationRules)
        .where(
          and(
            eq(notificationRules.orgId, orgId),
            eq(notificationRules.isDeleted, false),
          ),
        );
      const planLimit = await orgPlanLimit(tx, orgId, "notificationRules");
      if (planLimit !== null && total >= planLimit) {
        return {
          success: false as const,
          message: notificationRuleLimitMessage(planLimit),
          notificationRuleLimitReached: true,
        };
      }
      if (creationLimitMessage) {
        return { success: false as const, message: creationLimitMessage };
      }

      await tx.insert(notificationRules).values({
        name: input.data.name,
        isEnabled: input.data.isEnabled,
        rules: input.data.rules,
        channelId: input.data.channelId,
        roleId: input.data.roleId,
        gameId,
        orgId,
      });
      return {
        success: true as const,
        data: await loadNotificationRules(tx, orgId, gameId),
      };
    });
    return c.json(result);
  },
);
