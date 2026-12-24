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
