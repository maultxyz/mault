import { SET_NAME_MAX_LENGTH } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { binSets } from "../db/schema";
import {
  BIN_SET_CREATIONS_PER_HOUR,
  BIN_SETS_PER_ORG_LIMIT,
  BINS_PER_BIN_SET_LIMIT,
  HOURLY_CREATION_WINDOW,
} from "./constants/org-creation-limits";
import { REPACK_SLOTS_PER_BIN_SET_LIMIT } from "./constants/bin-sets";
import { orgCreationLimitMessage } from "./org-creation-limits";
import { isRuleGroupWithinLimits } from "./rule-groups";

export function binSetCreationLimitMessage(
  tx: Transaction,
  orgId: string,
  newBinSetCount = 1,
): Promise<string | null> {
  return orgCreationLimitMessage(tx, {
    table: binSets,
    orgIdColumn: binSets.orgId,
    createdAtColumn: binSets.createdAt,
    liveRowCondition: sql`${binSets.isDeleted} = false`,
    lockName: "bin-sets",
    orgId,
    maxLiveRows: BIN_SETS_PER_ORG_LIMIT,
    maxRowsCreatedPerWindow: BIN_SET_CREATIONS_PER_HOUR,
    creationWindow: HOURLY_CREATION_WINDOW,
    newRowCount: newBinSetCount,
    pluralEntityName: "presets",
  });
}

export function toBinSetName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name.trim().slice(0, SET_NAME_MAX_LENGTH).trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isValidBinNumber(binNumber: unknown): binNumber is number {
  return (
    typeof binNumber === "number" &&
    Number.isInteger(binNumber) &&
    binNumber >= 1 &&
    binNumber <= BINS_PER_BIN_SET_LIMIT
  );
}

export function areValidInitialBins(initialBins: unknown): boolean {
  if (!Array.isArray(initialBins)) return true;
  return (
    initialBins.length <= BINS_PER_BIN_SET_LIMIT &&
    initialBins.every(
      (bin) =>
        typeof bin === "object" &&
        bin !== null &&
        isValidBinNumber((bin as { binNumber?: unknown }).binNumber) &&
        isRuleGroupWithinLimits((bin as { rules?: unknown }).rules),
    )
  );
}

function areValidRepackSlots(repackSlots: unknown): boolean {
  if (repackSlots === undefined) return true;
  return (
    Array.isArray(repackSlots) &&
    repackSlots.length <= REPACK_SLOTS_PER_BIN_SET_LIMIT &&
    repackSlots.every(
      (slot) =>
        typeof slot === "object" &&
        slot !== null &&
        isRuleGroupWithinLimits((slot as { rule?: unknown }).rule),
    )
  );
}

export function areValidRepackRules(
  repackSlots: unknown,
  repackSiftRules: unknown,
): boolean {
  return (
    areValidRepackSlots(repackSlots) &&
    (repackSiftRules == null || isRuleGroupWithinLimits(repackSiftRules))
  );
}
