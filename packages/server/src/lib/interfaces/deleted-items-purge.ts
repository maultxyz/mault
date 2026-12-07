export interface DeletedItemsPurgeOptions {
  retentionDays: number;
  onlyCountsWithoutDeleting: boolean;
}

export type DeletedItemsPurgeCounts = Record<string, number>;

export interface DeletedItemsPurgeReport {
  purged: DeletedItemsPurgeCounts;
  keptBecauseStillReferenced: DeletedItemsPurgeCounts;
  storedObjectsRemoved: number;
}

export interface PurgedParentRows {
  wasPurged: boolean;
  childCounts: DeletedItemsPurgeCounts;
  storedObjectKeys: (string | null)[];
}
