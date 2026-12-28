import { movesCardsOutOfBusiness } from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { confirmMoveOutOfBusiness } from "@/lib/confirm-move-out-of-business";
import type {
  CollectionMoveConfirmationInput,
  LocationMoveConfirmationInput,
} from "@/lib/interfaces/private-inventory";

export function usePrivateMoveConfirmation() {
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();

  const loadCollections = () => queryClient.ensureQueryData(collectionsQueryOptions(orgId)).catch(() => []);

  const confirmMoveToLocation = async ({
    locationGuid,
    sourceLocationGuid,
    sourceCollectionGuids,
  }: LocationMoveConfirmationInput): Promise<boolean> => {
    const locations = await queryClient.ensureQueryData(storageLocationsQueryOptions(orgId, true)).catch(() => []);
    const target = locations.find((location) => location.guid === locationGuid);
    if (!target?.isPrivate) return true;
    const collections = await loadCollections();
    const leavesBusiness = movesCardsOutOfBusiness({
      target,
      sourceLocation: locations.find((location) => location.guid === sourceLocationGuid),
      sourceCollections: sourceCollectionGuids.map((guid) => collections.find((collection) => collection.guid === guid)),
    });
    return !leavesBusiness || confirmMoveOutOfBusiness({ targetKind: "location", targetName: target.name });
  };

  const confirmMoveToCollection = async ({
    targetCollectionGuid,
    sourceCollectionGuids,
  }: CollectionMoveConfirmationInput): Promise<boolean> => {
    const collections = await loadCollections();
    const target = collections.find((collection) => collection.guid === targetCollectionGuid);
    const leavesBusiness = movesCardsOutOfBusiness({
      target,
      sourceCollections: sourceCollectionGuids.map((guid) => collections.find((collection) => collection.guid === guid)),
    });
    return !leavesBusiness || confirmMoveOutOfBusiness({ targetKind: "collection", targetName: target?.name ?? "" });
  };

  return { confirmMoveToLocation, confirmMoveToCollection };
}
