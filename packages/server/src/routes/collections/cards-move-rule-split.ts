import {
  BULK_MOVE_RULES_FLAG,
  BULK_MOVE_RULES_MAX,
  BULK_SCAN_IDS_MAX,
  MOVE_RULE_SPLIT_PATH,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { z } from "zod";
import { MOVE_RULES_UNAVAILABLE_MESSAGE } from "../../lib/constants/move-rule-split";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { splitCardsByMoveRules } from "../../lib/move-rule-split";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { cardIdListQueue } from "../../lib/org-request-queue";
import { ruleGroupSchema } from "../../lib/rule-groups";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const moveRuleSplitRequestSchema = z.object({
  scanIds: z.array(z.string().regex(UUID_PATTERN)).min(1).max(BULK_SCAN_IDS_MAX),
  rules: z.array(ruleGroupSchema).min(1).max(BULK_MOVE_RULES_MAX),
});

export const moveRuleSplitRoute = new Hono<AppEnv>().post(
  MOVE_RULE_SPLIT_PATH,
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const orgId = c.get("orgId");
    const input = moveRuleSplitRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ success: false, message: "Invalid request." }, 400);
    const isEnabled = isFeatureEnabled(BULK_MOVE_RULES_FLAG, {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    if (!isEnabled) return c.json({ success: false, message: MOVE_RULES_UNAVAILABLE_MESSAGE });
    const split = cardIdListQueue.tryRun(orgId, () =>
      splitCardsByMoveRules(c.get("jwtClaims"), orgId, input.data),
    );
    if (!split) return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    return c.json({ success: true, data: await split });
  },
);
