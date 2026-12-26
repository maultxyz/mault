import { EMPTY_BIN_NEW_LOCATION, type EmptyBinLocationFormValues } from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateCollectionCards } from "@/features/collections/api/collection-cards";
import { emptyCollection } from "@/features/collections/api/collections";
import {
  createStorageLocation,
  moveCollectionToStorageLocation,
  storageLocationsQueryOptions,
} from "@/features/storage/api/storage";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { useActiveOrgId } from "@/hooks/use-org";

export function useEmptyCollections(collectionGuids: string[], onLocationCreated: (guid: string) => void) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { confirmMoveToLocation } = usePrivateMoveConfirmation();

  const refresh = () => {
    for (const guid of collectionGuids) invalidateCollectionCards(queryClient, guid);
    void queryClient.invalidateQueries({ queryKey: ["collections"] });
    void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
    void queryClient.invalidateQueries({ queryKey: ["billing"] });
    void queryClient.invalidateQueries({ queryKey: ["bin-counts"] });
  };

  const moveCards = useMutation({
    mutationFn: async ({ locationGuid, newName }: EmptyBinLocationFormValues) => {
      let targetGuid = locationGuid;
      if (locationGuid === EMPTY_BIN_NEW_LOCATION) {
        targetGuid = (await createStorageLocation({ name: newName })).guid;
        await queryClient.invalidateQueries({ queryKey: storageLocationsQueryOptions(orgId, true).queryKey });
        onLocationCreated(targetGuid);
      }
      const isConfirmed = await confirmMoveToLocation({
        locationGuid: targetGuid,
        sourceCollectionGuids: collectionGuids,
      });
      if (!isConfirmed) return null;
      let movedCount = 0;
      let queuedJobCount = 0;
      for (const collectionGuid of collectionGuids) {
        const result = await moveCollectionToStorageLocation(targetGuid, collectionGuid);
        if (result.queuedJob) queuedJobCount += 1;
        else movedCount += result.moved;
      }
      return { movedCount, queuedJobCount };
    },
    onSuccess: (result) => {
      if (!result) return;
      router.back();
      if (result.movedCount > 0 || result.queuedJobCount === 0) {
        showToast({ message: t("collections.emptyChoice.moved", { count: result.movedCount }), tone: "success" });
      }
    },
    onSettled: refresh,
  });

  const deleteCards = useMutation({
    mutationFn: async () => {
      for (const collectionGuid of collectionGuids) await emptyCollection(collectionGuid);
    },
    onSuccess: () => {
      router.back();
      showToast({ message: t("collections.bulk.emptied", { count: collectionGuids.length }), tone: "success" });
    },
    onSettled: refresh,
  });

  return { moveCards, deleteCards };
}
