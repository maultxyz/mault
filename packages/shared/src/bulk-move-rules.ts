import {
  BULK_MOVE_STAY_TARGET,
  MOVE_TARGET_COLLECTION_PREFIX,
} from "./constants/bulk-move-rules.constant";
import { evaluateRuleGroup } from "./evaluate-bin";
import type {
  BulkMovePlan,
  BulkMovePlanInput,
  MoveRuleSplit,
} from "./interfaces/bulk-move-rules.interface";
import type { SourceCard } from "./interfaces/card.interface";
import type { BinRuleGroup, FieldMeta } from "./interfaces/sort-bins.interface";

export function collectionMoveTarget(collectionGuid: string): string {
  return `${MOVE_TARGET_COLLECTION_PREFIX}${collectionGuid}`;
}

export function collectionGuidFromMoveTarget(target: string): string | null {
  return target.startsWith(MOVE_TARGET_COLLECTION_PREFIX)
    ? target.slice(MOVE_TARGET_COLLECTION_PREFIX.length)
    : null;
}

export function firstMatchingMoveRuleIndex(
  ruleCard: SourceCard,
  rules: BinRuleGroup[],
  fieldDefinitions: FieldMeta[],
): number | null {
  const index = rules.findIndex((group) => evaluateRuleGroup(ruleCard, group, fieldDefinitions));
  return index === -1 ? null : index;
}

export function planBulkMove(split: MoveRuleSplit, { rules, fallbackTarget }: BulkMovePlanInput): BulkMovePlan {
  const scanIdsByTarget = new Map<string, string[]>();
  const add = (target: string, scanIds: string[]) => {
    if (scanIds.length > 0) scanIdsByTarget.set(target, [...(scanIdsByTarget.get(target) ?? []), ...scanIds]);
  };
  rules.forEach((rule, index) => add(rule.target, split.scanIdsByRule[index] ?? []));
  add(fallbackTarget, split.unmatchedScanIds);
  const stayingCount = scanIdsByTarget.get(BULK_MOVE_STAY_TARGET)?.length ?? 0;
  scanIdsByTarget.delete(BULK_MOVE_STAY_TARGET);
  return {
    moves: [...scanIdsByTarget].map(([target, scanIds]) => ({ target, scanIds })),
    stayingCount,
  };
}
