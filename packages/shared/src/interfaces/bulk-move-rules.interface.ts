import type { BulkJobQueued } from "./bulk-jobs.interface";
import type { MoveCardsToCollectionResult } from "./collections.interface";
import type { ScannedCard } from "./scanner.interface";
import type { BinRuleGroup } from "./sort-bins.interface";

export interface BulkMoveRule {
  rules: BinRuleGroup;
  target: string;
}

export interface BulkMoveRules {
  rules: BulkMoveRule[];
  fallbackTarget: string;
}

export interface MoveByRulesRequest extends BulkMoveRules {
  scanIds: string[];
}

export type MoveByRulesResult = MoveCardsToCollectionResult & BulkJobQueued;

export interface MoveRuleCopy {
  isFoil?: boolean | null;
  foilType?: string | null;
  stamp?: string | null;
  language?: string | null;
}

export interface MoveRulesPreview {
  total: number;
  cardsByRule: ScannedCard[][];
  unmatchedCards: ScannedCard[];
}
