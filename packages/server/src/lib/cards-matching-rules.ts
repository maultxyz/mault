import { matchesAnyExportRule, type BinRuleGroup } from "@magic-vault/shared";
import type { Transaction } from "../db";
import { EXPORT_RULES_CHUNK_SIZE } from "./constants/export-rules";
import { loadCardsForRules, loadCardsQueuedForMoveByRules, loadRuleFields } from "./move-by-rules";

export async function findScanIdsMatchingRules(
  tx: Transaction,
  orgId: string,
  scanIds: string[],
  rules: BinRuleGroup[],
): Promise<string[] | null> {
  const { collectionCardIds, gameId } = await loadCardsQueuedForMoveByRules(tx, orgId, scanIds);
  if (collectionCardIds.length === 0) return [];
  if (gameId === null) return null;
  const fieldDefinitions = await loadRuleFields(tx, gameId);
  const matching = new Set<string>();
  for (let start = 0; start < collectionCardIds.length; start += EXPORT_RULES_CHUNK_SIZE) {
    const cards = await loadCardsForRules(
      tx,
      orgId,
      gameId,
      collectionCardIds.slice(start, start + EXPORT_RULES_CHUNK_SIZE),
    );
    for (const { row, ruleCard } of cards) {
      if (matchesAnyExportRule(ruleCard, rules, fieldDefinitions)) matching.add(row.scanId);
    }
  }
  return scanIds.filter((scanId) => matching.has(scanId.toLowerCase()));
}
