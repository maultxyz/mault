export interface ReadyToListBatch {
  changedCardCount: number;
  remainingCardCount: number;
  changedCollectionGuids: string[];
}

export interface MarkedReadyToListBatch extends ReadyToListBatch {
  markedAt: string;
  skippedForReviewCardCount: number;
}

export interface MarkedReadyToList {
  markedAt: string;
  markedCardCount: number;
  skippedForReviewCardCount: number;
  changedCollectionGuids: string[];
}

export interface UnmarkedReadyToList {
  unmarkedCardCount: number;
  changedCollectionGuids: string[];
}
