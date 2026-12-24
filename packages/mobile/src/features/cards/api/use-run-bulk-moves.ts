import { useMutation, useQueryClient } from "@tanstack/react-query";
import { collectionGuidFromMoveTarget, type BulkMove } from "@magic-vault/shared";
import { subscribeToQueuedBulkJobs } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { invalidateCollectionCards, moveCollectionCardsToCollection } from "@/features/collections/api/collection-cards";
import { moveCardsToStorageLocation } from "@/features/storage/api/storage";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { BulkMoveRunResult, BulkMoveSelection } from "@/lib/interfaces/cards";

export function useRunBulkMoves(selection: BulkMoveSelection | null) {
  const queryClient = useQueryClient();
  const { confirmMoveToLocation, confirmMoveToCollection } = usePrivateMoveConfirmation();
  const references = selection?.references ?? [];

  const moveCards = async ({ target, scanIds }: BulkMove): Promise<boolean> => {
    const scanIdSet = new Set(scanIds);
    const scanIdsByCollection = new Map<string, string[]>();
    for (const { scanId, collectionGuid } of references) {
      if (!scanIdSet.has(scanId)) continue;
      const collectionScanIds = scanIdsByCollection.get(collectionGuid);
      if (collectionScanIds) collectionScanIds.push(scanId);
      else scanIdsByCollection.set(collectionGuid, [scanId]);
    }
    const targetCollectionGuid = collectionGuidFromMoveTarget(target);
    if (!targetCollectionGuid) {
      const confirmed = await confirmMoveToLocation({
        locationGuid: target,
        sourceLocationGuid: selection?.storageLocationGuid,
        sourceCollectionGuids: [...scanIdsByCollection.keys()],
      });
      if (confirmed) await moveCardsToStorageLocation(target, scanIds);
      return confirmed;
    }
    scanIdsByCollection.delete(targetCollectionGuid);
    if (scanIdsByCollection.size === 0) return true;
    const confirmed = await confirmMoveToCollection({
      targetCollectionGuid,
      sourceCollectionGuids: [...scanIdsByCollection.keys()],
    });
    if (!confirmed) return false;
    await Promise.all(
      [...scanIdsByCollection].map(([collectionGuid, collectionScanIds]) =>
        moveCollectionCardsToCollection(collectionGuid, collectionScanIds, targetCollectionGuid),
      ),
    );
    return true;
  };

  return useMutation({
    mutationFn: async (moves: BulkMove[]): Promise<BulkMoveRunResult> => {
      const result: BulkMoveRunResult = { remainingMoves: moves, hasMoved: false, isQueued: false, error: null };
      const unsubscribe = subscribeToQueuedBulkJobs(() => {
        result.isQueued = true;
      });
      try {
        for (const move of moves) {
          if (!(await moveCards(move))) break;
          result.hasMoved = true;
          result.remainingMoves = result.remainingMoves.slice(1);
        }
      } catch (error) {
        result.error = error;
      } finally {
        unsubscribe();
      }
      return result;
    },
    onSettled: () => {
      for (const collectionGuid of new Set(references.map((reference) => reference.collectionGuid))) {
        invalidateCollectionCards(queryClient, collectionGuid);
      }
      void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
    },
  });
}
