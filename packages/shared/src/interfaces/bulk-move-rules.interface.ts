import type { BinRuleGroup } from "./sort-bins.interface";

export interface MoveRuleSplitRequest {
  scanIds: string[];
  rules: BinRuleGroup[];
}

export interface MoveRuleSplit {
  scanIdsByRule: string[][];
  unmatchedScanIds: string[];
}

export interface BulkMoveRule {
  rules: BinRuleGroup;
  target: string;
}

export interface BulkMovePlanInput {
  rules: BulkMoveRule[];
  fallbackTarget: string;
}

export interface BulkMove {
  target: string;
  scanIds: string[];
}

export interface BulkMovePlan {
  moves: BulkMove[];
  stayingCount: number;
}
