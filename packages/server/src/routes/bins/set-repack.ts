import {
  REPACK_ALLOWED_DUPLICATES_MAX,
  type BinRuleGroup,
  type RepackSlot,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binSets } from "../../db/schema";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { areValidRepackRules } from "../../lib/bin-set-limits";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { clearAllBinRules, loadSets, snapshotBinSet } from "./shared";
import { REPACK_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import { orgHasFeature } from "../../lib/plan-config";

function toSiftRules(rules: BinRuleGroup | null): BinRuleGroup | null {
  return rules && rules.conditions.length > 0 ? rules : null;
}

function toUniqueBy(uniqueBy: string | null): string | null {
  const trimmed = uniqueBy?.trim();
  return trimmed ? trimmed : null;
}

function isAllowedDuplicateCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= REPACK_ALLOWED_DUPLICATES_MAX
  );
}

export const setRepackRoute = new Hono<AppEnv>().put(
  "/:guid/repack",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const {
      isRepackMode,
      repackSlots,
      repackUniqueBy,
      repackSiftRules,
      repackMultiplePacks,
      repackAllowedDuplicates,
    } = await c.req.json<{
      isRepackMode: boolean;
      repackSlots: RepackSlot[];
      repackUniqueBy?: string | null;
      repackSiftRules?: BinRuleGroup | null;
      repackMultiplePacks?: boolean;
      repackAllowedDuplicates?: number;
    }>();
    if (!areValidRepackRules(repackSlots, repackSiftRules)) {
      return c.json({ success: false, message: "Invalid repack rules." }, 400);
    }
    if (
      repackAllowedDuplicates !== undefined &&
      !isAllowedDuplicateCount(repackAllowedDuplicates)
    ) {
      return c.json(
        { success: false, message: "Invalid number of allowed duplicates." },
        400,
      );
    }
    const savesAllowedDuplicates =
      repackAllowedDuplicates !== undefined &&
      isFeatureEnabled("repackDuplicates", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      });
    const result = await auditedQuery(c, async (tx, audit) => {
      const target = await tx.query.binSets.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: { id: true, guid: true, isRepackMode: true },
      });
      if (!target) return { message: "Set not found.", success: false };
      if (
        isRepackMode &&
        !target.isRepackMode &&
        !(await orgHasFeature(tx, orgId, "repacks"))
      ) {
        return {
          success: false,
          message: REPACK_UPGRADE_MESSAGE,
          upgradeRequired: true,
        };
      }

      if (isRepackMode && !target.isRepackMode) {
        await snapshotBinSet(tx, audit, target.id, target.guid!, orgId);
        await clearAllBinRules(tx, target.id);
      }

      await tx
        .update(binSets)
        .set({
          isRepackMode,
          repackSlots,
          ...(repackUniqueBy !== undefined && {
            repackUniqueBy: toUniqueBy(repackUniqueBy),
          }),
          ...(repackSiftRules !== undefined && {
            repackSiftRules: toSiftRules(repackSiftRules),
          }),
          ...(typeof repackMultiplePacks === "boolean" && {
            repackMultiplePacks,
          }),
          ...(savesAllowedDuplicates && { repackAllowedDuplicates }),
          updatedAt: new Date(),
        })
        .where(eq(binSets.id, target.id));
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
