import {
  BULK_SCAN_IDS_MAX,
  CARDS_MATCHING_RULES_PATH,
  EXPORT_RULES_FLAG,
  EXPORT_RULES_MAX,
  type CardsMatchingRules,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { z } from "zod";
import { authReadQuery } from "../../db";
import { findScanIdsMatchingRules } from "../../lib/cards-matching-rules";
import {
  EXPORT_RULES_SINGLE_GAME_MESSAGE,
  EXPORT_RULES_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/export-rules";
import { FULL_CARD_LIST_QUEUE_FULL_MESSAGE } from "../../lib/constants/org-request-queues";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { cardExportQueue } from "../../lib/org-request-queue";
import { ruleGroupSchema } from "../../lib/rule-groups";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const cardsMatchingRulesRequestSchema = z.object({
  scanIds: z.array(z.string().regex(UUID_PATTERN)).min(1).max(BULK_SCAN_IDS_MAX),
  rules: z.array(ruleGroupSchema).min(1).max(EXPORT_RULES_MAX),
});

export const cardsMatchingRulesRoute = new Hono<AppEnv>().post(
  CARDS_MATCHING_RULES_PATH,
  requireAuth,
  requireOrg,
  markRequestAsReadOnly,
  async (c) => {
    const orgId = c.get("orgId");
    const input = cardsMatchingRulesRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ success: false, message: "Invalid request." }, 400);
    const isEnabled = isFeatureEnabled(EXPORT_RULES_FLAG, {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    if (!isEnabled) return c.json({ success: false, message: EXPORT_RULES_UNAVAILABLE_MESSAGE });
    const queued = cardExportQueue.tryRun(orgId, () =>
      authReadQuery(c.get("jwtClaims"), (tx) =>
        findScanIdsMatchingRules(tx, orgId, input.data.scanIds, input.data.rules),
      ),
    );
    if (!queued) return c.json({ success: false, message: FULL_CARD_LIST_QUEUE_FULL_MESSAGE }, 429);
    const scanIds = await queued;
    if (scanIds === null) return c.json({ success: false, message: EXPORT_RULES_SINGLE_GAME_MESSAGE });
    const data: CardsMatchingRules = { scanIds };
    return c.json({ success: true, data });
  },
);
