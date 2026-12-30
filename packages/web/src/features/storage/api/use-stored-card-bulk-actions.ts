import {
  removeCollectionCards,
  setCollectionCardTags,
  setCollectionCardsCondition,
  setCollectionCardsFoilType,
} from "@/features/collections/api/collections";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import {
  moveCardsToStorageLocation,
  removeCardsFromStorageLocations,
  storageLocationKeys,
} from "@/features/storage/api/storage-locations";
import { useOrg } from "@/features/companies/api/use-organization";
import { confirmMoveToCollectionLeavingBusiness, confirmMoveToLocationLeavingBusiness } from "@/features/storage/lib/private-moves";
import { privateInventoryErrorMessage } from "@/lib/private-inventory-errors";
import { toast } from "@/lib/toast";
import type {
  CardCondition,
  CardmarketCondition,
  CardTag,
  Result,
  StorageLocationCardReference,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function scanIdsByCollection(references: StorageLocationCardReference[]) {
  const grouped = new Map<string, string[]>();
  for (const { scanId, collectionGuid } of references) {
    grouped.set(collectionGuid, [...(grouped.get(collectionGuid) ?? []), scanId]);
  }
  return grouped;
}

export function useStoredCardBulkActions() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const { moveCardsToCollection } = useScannedCards();
  const [isUpdating, setIsUpdating] = useState(false);

  const refresh = (collectionGuids: Iterable<string>) => {
    void queryClient.invalidateQueries({ queryKey: storageLocationKeys.root() });
    for (const collectionGuid of collectionGuids) {
      void invalidateCollectionCards(queryClient, collectionGuid);
    }
  };

  const runPerCollection = async (
    references: StorageLocationCardReference[],
    request: (
      collectionGuid: string,
      scanIds: string[],
    ) => Promise<Result<unknown>>,
  ) => {
    const grouped = scanIdsByCollection(references);
    setIsUpdating(true);
    try {
      const results = await Promise.all(
        [...grouped].map(([collectionGuid, scanIds]) =>
          request(collectionGuid, scanIds),
        ),
      );
      const succeeded = results.every((result) => result.success);
      if (!succeeded) toast.error(t("toasts.failed"));
      return succeeded;
    } catch (error) {
      console.error("Failed to update stored cards:", error);
      toast.error(t("toasts.failed"));
      return false;
    } finally {
      setIsUpdating(false);
      refresh(grouped.keys());
    }
  };

  return {
    isUpdating,
    setFoilType: (
      references: StorageLocationCardReference[],
      foilType: string | null,
    ) =>
      runPerCollection(references, (collectionGuid, scanIds) =>
        setCollectionCardsFoilType(collectionGuid, scanIds, foilType),
      ),
    setCondition: (
      references: StorageLocationCardReference[],
      condition: CardCondition,
      cardmarketCondition: CardmarketCondition | null = null,
    ) =>
      runPerCollection(references, (collectionGuid, scanIds) =>
        setCollectionCardsCondition(collectionGuid, scanIds, condition, cardmarketCondition),
      ),
    setTags: (
      references: StorageLocationCardReference[],
      tags: CardTag[],
      enabled: boolean,
    ) =>
      runPerCollection(references, (collectionGuid, scanIds) =>
        setCollectionCardTags(collectionGuid, { scanIds, tags, enabled }),
      ),
    deleteCards: (references: StorageLocationCardReference[]) =>
      runPerCollection(references, (collectionGuid, scanIds) =>
        removeCollectionCards(collectionGuid, scanIds),
      ),
    moveToLocation: async (
      references: StorageLocationCardReference[],
      locationGuid: string,
      sourceLocationGuid?: string,
    ) => {
      const confirmed = await confirmMoveToLocationLeavingBusiness(queryClient, {
        orgId: activeOrg?.id,
        locationGuid,
        sourceLocationGuid,
        sourceCollectionGuids: [...scanIdsByCollection(references).keys()],
      });
      if (!confirmed) return false;
      setIsUpdating(true);
      try {
        const result = await moveCardsToStorageLocation(
          locationGuid,
          references.map((reference) => reference.scanId),
        );
        if (!result.success || !result.data) {
          toast.error(privateInventoryErrorMessage(result) ?? result.message ?? t("toasts.failed"));
          return false;
        }
        if (!result.data.queuedJob) {
          toast.success(t("toasts.cardsMoved", { count: result.data.moved }));
        }
        return true;
      } catch (error) {
        console.error("Failed to move stored cards:", error);
        toast.error(t("toasts.failed"));
        return false;
      } finally {
        setIsUpdating(false);
        refresh(scanIdsByCollection(references).keys());
      }
    },
    moveToCollection: async (
      references: StorageLocationCardReference[],
      targetCollectionGuid: string,
    ) => {
      const grouped = [...scanIdsByCollection(references)].filter(
        ([collectionGuid]) => collectionGuid !== targetCollectionGuid,
      );
      const targetName =
        queryClient
          .getQueryData(collectionsQueryOptions.queryKey)
          ?.find((collection) => collection.guid === targetCollectionGuid)
          ?.name ?? "";
      const confirmed = await confirmMoveToCollectionLeavingBusiness(queryClient, {
        targetCollectionGuid,
        sourceCollectionGuids: grouped.map(([collectionGuid]) => collectionGuid),
      });
      if (!confirmed) return false;
      setIsUpdating(true);
      try {
        const movedCounts = await Promise.all(
          grouped.map(([sourceCollectionGuid, scanIds]) =>
            moveCardsToCollection({
              sourceCollectionGuid,
              targetCollectionGuid,
              scanIds,
            }),
          ),
        );
        if (movedCounts.some((moved) => moved == null)) {
          toast.error(t("toasts.moveToCollectionFailed"));
          return false;
        }
        const moved = movedCounts.reduce<number>(
          (total, count) => total + (count ?? 0),
          0,
        );
        toast.success(
          t("toasts.cardsMovedToCollection", { count: moved, name: targetName }),
        );
        return true;
      } finally {
        setIsUpdating(false);
        refresh([]);
      }
    },
    removeFromLocation: async (references: StorageLocationCardReference[]) => {
      setIsUpdating(true);
      try {
        const result = await removeCardsFromStorageLocations(
          references.map((reference) => reference.scanId),
        );
        if (!result.success || !result.data) {
          toast.error(result.message ?? t("toasts.failed"));
          return false;
        }
        if (!result.data.queuedJob) {
          toast.success(
            t("pickList.toasts.removed", { count: result.data.removed }),
          );
        }
        return true;
      } catch (error) {
        console.error("Failed to remove stored cards:", error);
        toast.error(t("toasts.failed"));
        return false;
      } finally {
        setIsUpdating(false);
        refresh(scanIdsByCollection(references).keys());
      }
    },
  };
}
