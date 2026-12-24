import {
  BULK_MOVE_STAY_TARGET,
  MOVE_TARGET_COLLECTION_PREFIX,
} from "./constants/bulk-move-rules.constant";
import { RULE_PREVIEW_SAMPLE_SIZE } from "./constants/rule-builder.constant";
import { evaluateRuleGroup } from "./evaluate-bin";
import type {
  BulkMoveRules,
  MoveRuleCopy,
  MoveRulesPreview,
} from "./interfaces/bulk-move-rules.interface";
import type { SourceCard } from "./interfaces/card.interface";
import type { ScannedCard } from "./interfaces/scanner.interface";
import type { BinRuleGroup, FieldMeta } from "./interfaces/sort-bins.interface";
import { countIncompleteRuleConditions } from "./rule-builder";
import { toRuleCard } from "./scan-rule-fields";

export function collectionMoveTarget(collectionGuid: string): string {
  return `${MOVE_TARGET_COLLECTION_PREFIX}${collectionGuid}`;
}

export function collectionGuidFromMoveTarget(target: string): string | null {
  return target.startsWith(MOVE_TARGET_COLLECTION_PREFIX)
    ? target.slice(MOVE_TARGET_COLLECTION_PREFIX.length)
    : null;
}

export function moveTargetsOfRules({ rules, fallbackTarget }: BulkMoveRules): string[] {
  const targets = new Set([...rules.map((rule) => rule.target), fallbackTarget]);
  targets.delete(BULK_MOVE_STAY_TARGET);
  return [...targets].sort();
}

export function moveRuleCard<TCard extends object>(card: TCard, copy: MoveRuleCopy): TCard {
  return toRuleCard(copy.language ? { ...card, lang: copy.language } : card, {
    isFoil: !!copy.isFoil,
    foilType: copy.foilType,
    stamp: copy.stamp,
  });
}

export function firstMatchingMoveRuleIndex(
  ruleCard: SourceCard,
  rules: BinRuleGroup[],
  fieldDefinitions: FieldMeta[],
): number | null {
  const index = rules.findIndex((group) => evaluateRuleGroup(ruleCard, group, fieldDefinitions));
  return index === -1 ? null : index;
}

export function moveTargetForCard(
  ruleCard: SourceCard,
  { rules, fallbackTarget }: BulkMoveRules,
  fieldDefinitions: FieldMeta[],
): string {
  const index = firstMatchingMoveRuleIndex(ruleCard, rules.map((rule) => rule.rules), fieldDefinitions);
  return index === null ? fallbackTarget : rules[index].target;
}

export function newestScannedCards(cardLists: ScannedCard[][]): ScannedCard[] {
  return cardLists
    .flat()
    .sort((a, b) => b.scannedAt - a.scannedAt)
    .slice(0, RULE_PREVIEW_SAMPLE_SIZE);
}

export function previewMoveRules(
  cards: ScannedCard[],
  rules: BinRuleGroup[],
  fieldDefinitions: FieldMeta[],
): MoveRulesPreview {
  const finishedRules = rules.map((group) =>
    countIncompleteRuleConditions(group) === 0 ? group : { ...group, conditions: [] },
  );
  const preview: MoveRulesPreview = {
    total: cards.length,
    cardsByRule: rules.map(() => []),
    unmatchedCards: [],
  };
  for (const entry of cards) {
    const index = firstMatchingMoveRuleIndex(moveRuleCard(entry.card, entry), finishedRules, fieldDefinitions);
    (index === null ? preview.unmatchedCards : preview.cardsByRule[index]).push(entry);
  }
  return preview;
}
