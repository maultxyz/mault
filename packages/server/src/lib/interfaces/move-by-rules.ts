import type { SourceCard } from "@magic-vault/shared";

export interface MoveByRulesTargets {
  collectionIdByGuid: Map<string, number>;
  locationIdByGuid: Map<string, number>;
}

export interface CardToMoveByRules {
  id: number;
  scanId: string;
  collectionId: number;
  collectionGuid: string;
  locationId: number | null;
}

export interface CardForRules {
  row: CardToMoveByRules;
  ruleCard: SourceCard;
}
