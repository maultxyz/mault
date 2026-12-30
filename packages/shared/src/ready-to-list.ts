import type {
  MarkedReadyToList,
  MarkedReadyToListBatch,
  ReadyToListBatch,
  UnmarkedReadyToList,
} from "./interfaces/ready-to-list.interface";
import type { MarkReadyToListRequest, ReadyToListScope, UndoReadyToListRequest } from "./schemas/ready-to-list.schema";

export async function markAllReadyToList(
  scope: ReadyToListScope,
  sendBatch: (request: MarkReadyToListRequest) => Promise<MarkedReadyToListBatch>,
): Promise<MarkedReadyToList> {
  const changedCollectionGuids = new Set<string>();
  let markedCardCount = 0;
  let markedAt: string | undefined;
  for (;;) {
    const batch = await sendBatch({ ...scope, ...(markedAt ? { markedAt } : {}) });
    markedAt = batch.markedAt;
    markedCardCount += batch.changedCardCount;
    for (const guid of batch.changedCollectionGuids) changedCollectionGuids.add(guid);
    if (batch.remainingCardCount === 0 || batch.changedCardCount === 0) {
      return {
        markedAt,
        markedCardCount,
        skippedForReviewCardCount: batch.skippedForReviewCardCount,
        changedCollectionGuids: [...changedCollectionGuids],
      };
    }
  }
}

export async function undoAllReadyToList(
  markedAt: string,
  sendBatch: (request: UndoReadyToListRequest) => Promise<ReadyToListBatch>,
): Promise<UnmarkedReadyToList> {
  const changedCollectionGuids = new Set<string>();
  let unmarkedCardCount = 0;
  for (;;) {
    const batch = await sendBatch({ markedAt });
    unmarkedCardCount += batch.changedCardCount;
    for (const guid of batch.changedCollectionGuids) changedCollectionGuids.add(guid);
    if (batch.remainingCardCount === 0 || batch.changedCardCount === 0) {
      return { unmarkedCardCount, changedCollectionGuids: [...changedCollectionGuids] };
    }
  }
}
