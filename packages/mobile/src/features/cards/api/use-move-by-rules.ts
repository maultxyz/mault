import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  collectionGuidFromMoveTarget,
  moveTargetsOfRules,
  type BulkMoveRules,
  type MoveByRulesResult,
} from "@magic-vault/shared";
import { invalidateCollectionCards } from "@/features/collections/api/collection-cards";
import { moveCardsByRules } from "@/features/storage/api/storage";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { BulkMoveSelection } from "@/lib/interfaces/cards";

export function useMoveByRules(selection: BulkMoveSelection | null) {
  const queryClient = useQueryClient();
  const { confirmMoveToLocation, confirmMoveToCollection } = usePrivateMoveConfirmation();
  const references = selection?.references ?? [];
  const sourceCollectionGuids = [...new Set(references.map((reference) => reference.collectionGuid))];

  const confirmTargets = async (rules: BulkMoveRules): Promise<boolean> => {
    for (const target of moveTargetsOfRules(rules)) {
      const targetCollectionGuid = collectionGuidFromMoveTarget(target);
      const confirmed = targetCollectionGuid
        ? await confirmMoveToCollection({
            targetCollectionGuid,
            sourceCollectionGuids: sourceCollectionGuids.filter((guid) => guid !== targetCollectionGuid),
          })
        : await confirmMoveToLocation({
            locationGuid: target,
            sourceLocationGuid: selection?.storageLocationGuid,
            sourceCollectionGuids,
          });
      if (!confirmed) return false;
    }
    return true;
  };

  return useMutation({
    mutationFn: async (rules: BulkMoveRules): Promise<MoveByRulesResult | null> => {
      if (!(await confirmTargets(rules))) return null;
      return moveCardsByRules({ scanIds: references.map((reference) => reference.scanId), ...rules });
    },
    onSettled: () => {
      for (const collectionGuid of sourceCollectionGuids) invalidateCollectionCards(queryClient, collectionGuid);
      void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
    },
  });
}
