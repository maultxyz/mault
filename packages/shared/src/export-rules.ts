import { firstMatchingMoveRuleIndex } from "./bulk-move-rules";
import type { SourceCard } from "./interfaces/card.interface";
import type { MoveRulesPreview } from "./interfaces/bulk-move-rules.interface";
import type { ScannedCard } from "./interfaces/scanner.interface";
import type { BinRuleGroup, FieldMeta } from "./interfaces/sort-bins.interface";

export function matchesAnyExportRule(
  ruleCard: SourceCard,
  rules: BinRuleGroup[],
  fieldDefinitions: FieldMeta[],
): boolean {
  return firstMatchingMoveRuleIndex(ruleCard, rules, fieldDefinitions) !== null;
}

export function exportedCardsOfPreview({ cardsByRule }: Pick<MoveRulesPreview, "cardsByRule">): ScannedCard[] {
  return cardsByRule.flat().sort((a, b) => b.scannedAt - a.scannedAt);
}
