import {
  BULK_MOVE_RULES_FLAG,
  BULK_MOVE_RULES_MAX,
  BULK_MOVE_STAY_TARGET,
  BULK_SCAN_IDS_MAX,
  collectionGuidFromMoveTarget,
  MOVE_BY_RULES_PATH,
  moveTargetsOfRules,
  STORAGE_MOVE_CARDS_MAX,
  type MoveByRulesResult,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { auditedQuery } from "../../lib/audit/audited-query";
import { BulkJobStarter, isLargeBulkAction, runsQueuedOperations } from "../../lib/bulk-jobs/queue";
import { BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE } from "../../lib/constants/bulk-jobs";
import {
  MOVE_RULES_SINGLE_GAME_MESSAGE,
  MOVE_RULES_TARGET_NOT_FOUND_MESSAGE,
  MOVE_RULES_UNAVAILABLE_MESSAGE,
} from "../../lib/constants/move-by-rules";
import { STORAGE_LOCKED_RESULT } from "../../lib/constants/plan-access";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { isFeatureEnabled } from "../../lib/feature-flags";
import type { AfterBulkJobCommit } from "../../lib/interfaces/bulk-jobs";
import {
  findMoveByRulesTargets,
  finishMoveByRules,
  loadCardsQueuedForMoveByRules,
  moveCardsByRules,
} from "../../lib/move-by-rules";
import { orgHasFeature } from "../../lib/plan-config";
import { assertPrivateCardsFitLocation } from "../../lib/private-inventory";
import { ruleGroupSchema } from "../../lib/rule-groups";
import { uuidArraySql } from "../../lib/sql-arrays";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

const moveTargetSchema = z
  .string()
  .refine(
    (target) =>
      target === BULK_MOVE_STAY_TARGET || UUID_PATTERN.test(collectionGuidFromMoveTarget(target) ?? target),
  );

const moveByRulesRequestSchema = z.object({
  scanIds: z.array(z.string().regex(UUID_PATTERN)).min(1).max(BULK_SCAN_IDS_MAX),
  rules: z
    .array(z.object({ rules: ruleGroupSchema, target: moveTargetSchema }))
    .min(1)
    .max(BULK_MOVE_RULES_MAX),
  fallbackTarget: moveTargetSchema,
});

export const moveCardsByRulesRoute = new Hono<AppEnv>().post(
  MOVE_BY_RULES_PATH,
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const input = moveByRulesRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ success: false, message: "Invalid request." }, 400);
    const isEnabled = isFeatureEnabled(BULK_MOVE_RULES_FLAG, {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    if (!isEnabled) return c.json({ success: false, message: MOVE_RULES_UNAVAILABLE_MESSAGE });
    const { scanIds, ...rules } = input.data;
    const inBackground = isLargeBulkAction(scanIds.length) && (await runsQueuedOperations(c, true));
    if (!inBackground && scanIds.length > STORAGE_MOVE_CARDS_MAX) {
      return c.json({ success: false, message: "Invalid cards." }, 400);
    }
    const jobs = new BulkJobStarter();
    const afterCommits: AfterBulkJobCommit[] = [];
    const result = await auditedQuery(c, async (tx, audit) => {
      const targets = moveTargetsOfRules(rules);
      const hasLocationTarget = targets.some((target) => !collectionGuidFromMoveTarget(target));
      if (hasLocationTarget && !(await orgHasFeature(tx, orgId, "storage"))) return STORAGE_LOCKED_RESULT;
      const { collectionCardIds, gameId } = await loadCardsQueuedForMoveByRules(tx, orgId, scanIds);
      if (gameId === null) return { success: false, message: MOVE_RULES_SINGLE_GAME_MESSAGE };
      const { collectionIdByGuid, locationIdByGuid } = await findMoveByRulesTargets(tx, orgId, gameId, rules);
      if (collectionIdByGuid.size + locationIdByGuid.size < targets.length) {
        return { success: false, message: MOVE_RULES_TARGET_NOT_FOUND_MESSAGE };
      }
      for (const locationId of locationIdByGuid.values()) {
        await assertPrivateCardsFitLocation(
          tx,
          locationId,
          sql`cc.org_id = ${orgId} AND cc.guid = ANY(${uuidArraySql(scanIds)})`,
        );
      }
      const plan = { kind: "moveByRules" as const, gameId, ...rules };
      if (inBackground) {
        const queuedJob = await jobs.queue(tx, c, {
          subjectGuid: randomUUID(),
          subjectName: "",
          plan: { ...plan, items: collectionCardIds },
        });
        const data: MoveByRulesResult = { moved: collectionCardIds.length, queuedJob };
        return { success: true, data };
      }
      const data: MoveByRulesResult = { moved: 0 };
      for (let start = 0; start < collectionCardIds.length; start += BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE) {
        const { movedCount, afterCommit } = await moveCardsByRules(
          tx,
          audit,
          orgId,
          plan,
          collectionCardIds.slice(start, start + BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE),
        );
        data.moved += movedCount;
        afterCommits.push(afterCommit);
      }
      afterCommits.push(await finishMoveByRules(audit, orgId, data.moved));
      return { success: true, data };
    });
    jobs.startAfterCommit();
    for (const afterCommit of afterCommits) afterCommit();
    return c.json(result);
  },
);
