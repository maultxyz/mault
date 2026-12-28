import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage-locations";
import type {
  CollectionMoveConfirmationInput,
  LocationMoveConfirmationInput,
} from "@/lib/interfaces/private-inventory";
import { confirmMoveOutOfBusiness } from "@/lib/private-move-confirmation";
import { movesCardsOutOfBusiness } from "@magic-vault/shared";
import type { QueryClient } from "@tanstack/react-query";

export async function confirmMoveToLocationLeavingBusiness(
  queryClient: QueryClient,
  { orgId, locationGuid, sourceLocationGuid, sourceCollectionGuids }: LocationMoveConfirmationInput,
): Promise<boolean> {
  const locations = await queryClient
    .ensureQueryData(storageLocationsQueryOptions(orgId))
    .catch(() => []);
  const target = locations.find((location) => location.guid === locationGuid);
  if (!target?.isPrivate) return true;
  const collections = await queryClient
    .ensureQueryData(collectionsQueryOptions)
    .catch(() => []);
  const leavesBusiness = movesCardsOutOfBusiness({
    target,
    sourceLocation: locations.find((location) => location.guid === sourceLocationGuid),
    sourceCollections: sourceCollectionGuids.map((guid) =>
      collections.find((collection) => collection.guid === guid),
    ),
  });
  return !leavesBusiness || confirmMoveOutOfBusiness({ targetKind: "location", targetName: target.name });
}

export async function confirmMoveToCollectionLeavingBusiness(
  queryClient: QueryClient,
  { targetCollectionGuid, sourceCollectionGuids }: CollectionMoveConfirmationInput,
): Promise<boolean> {
  const collections = await queryClient
    .ensureQueryData(collectionsQueryOptions)
    .catch(() => []);
  const target = collections.find((collection) => collection.guid === targetCollectionGuid);
  const leavesBusiness = movesCardsOutOfBusiness({
    target,
    sourceCollections: sourceCollectionGuids.map((guid) =>
      collections.find((collection) => collection.guid === guid),
    ),
  });
  return (
    !leavesBusiness ||
    confirmMoveOutOfBusiness({ targetKind: "collection", targetName: target?.name ?? "" })
  );
}
