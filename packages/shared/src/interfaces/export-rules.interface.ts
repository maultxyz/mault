import type { BinRuleGroup } from "./sort-bins.interface";

export interface CardsMatchingRulesRequest {
  scanIds: string[];
  rules: BinRuleGroup[];
}

export interface CardsMatchingRules {
  scanIds: string[];
}
