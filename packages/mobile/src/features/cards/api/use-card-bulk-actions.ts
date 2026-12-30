import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  exportFilename,
  type CardConditionFields,
  type CardTag,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { subscribeToQueuedBulkJobs } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { shareCsv } from "@/features/cards/lib/share-csv";
import { warnAboutUnmatchedExportCards } from "@/features/cards/lib/warn-about-unmatched-export-cards";
import {
  downloadCollectionCsv,
  invalidateCollectionCards,
  markCollectionCardsDownloaded,
  moveCollectionCardsToCollection,
  removeCollectionCards,
  setCollectionCardTags,
  setCollectionCardsCondition,
  setCollectionCardsFoilType,
} from "@/features/collections/api/collection-cards";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useExportAdapters } from "@/features/csv-export-templates/api/use-export-adapters";
import {
  downloadStorageLocationCsv,
  markStorageLocationCardsDownloaded,
  moveCardsToStorageLocation,
  removeCardsFromStorageLocations,
} from "@/features/storage/api/storage";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { CardBulkActionRun, CardBulkActionsOptions, CardExportRun } from "@/lib/interfaces/cards";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useCardBulkActions({ references, storageLocationGuid, exportName, onFinished, onExported }: CardBulkActionsOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { confirmMoveToLocation, confirmMoveToCollection } = usePrivateMoveConfirmation();
  const collections = useQuery(collectionsQueryOptions(orgId));
  const count = references.length;
  const scanIds = useMemo(() => references.map((reference) => reference.scanId), [references]);

  const scanIdsByCollection = useMemo(() => {
    const grouped = new Map<string, string[]>();
    for (const { scanId, collectionGuid } of references) {
      grouped.set(collectionGuid, [...(grouped.get(collectionGuid) ?? []), scanId]);
    }
    return grouped;
  }, [references]);

  const selectedCollections = useMemo(
    () => (collections.data ?? []).filter((collection) => scanIdsByCollection.has(collection.guid)),
    [collections.data, scanIdsByCollection],
  );
  const selectedGameGuids = [...new Set(selectedCollections.map((collection) => collection.game?.guid ?? null))];
  const hasSingleGame = selectedGameGuids.length === 1;
  const singleGameFoilTypes = hasSingleGame ? (selectedCollections[0]?.game?.foilTypes ?? []) : [];
  const foilOptions = hasSingleGame
    ? singleGameFoilTypes.length > 0
      ? singleGameFoilTypes
      : [t("cardDetail.foil")]
    : null;
  const exportGameKeys = useMemo(
    () => selectedCollections.map((collection) => collection.game?.key),
    [selectedCollections],
  );
  const exportAdapters = useExportAdapters(exportGameKeys);
  const targetCollections = hasSingleGame
    ? (collections.data ?? []).filter(
        (collection) =>
          (collection.game?.guid ?? null) === selectedGameGuids[0] &&
          !(scanIdsByCollection.size === 1 && scanIdsByCollection.has(collection.guid)),
      )
    : [];

  const refresh = () => {
    for (const collectionGuid of scanIdsByCollection.keys()) invalidateCollectionCards(queryClient, collectionGuid);
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    void queryClient.invalidateQueries({ queryKey: ["collections"] });
    void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
  };

  const run = useMutation({
    mutationFn: async ({ work }: CardBulkActionRun) => {
      let isQueued = false;
      const unsubscribe = subscribeToQueuedBulkJobs(() => {
        isQueued = true;
      });
      try {
        await work();
      } finally {
        unsubscribe();
      }
      return { isQueued };
    },
    onSuccess: ({ isQueued }, { successMessage }) => {
      onFinished();
      if (!isQueued) showToast({ message: successMessage, tone: "success" });
    },
    onError: (error) => showToast({ message: errorMessageWithReason(t("cardBulk.failed"), error, t), tone: "destructive" }),
    onSettled: refresh,
  });

  const perCollection =
    (request: (collectionGuid: string, collectionScanIds: string[]) => Promise<unknown>) => () =>
      Promise.all(
        [...scanIdsByCollection].map(([collectionGuid, collectionScanIds]) => request(collectionGuid, collectionScanIds)),
      );

  const exportCsv = useMutation({
    mutationFn: async ({ adapter, listedOn }: CardExportRun) => {
      const includesUnmatchedCards = billing?.featureFlags?.unmatchedExportCardsWarning === true;
      const request = { format: adapter.key, combineDuplicates: true, scanIds, listedOn, includesUnmatchedCards };
      const [onlyCollectionGuid] = scanIdsByCollection.keys();
      const { csv, unmatchedCards } = storageLocationGuid
        ? await downloadStorageLocationCsv(storageLocationGuid, request)
        : await downloadCollectionCsv(onlyCollectionGuid, request);
      const slug = exportName.replace(/\s+/g, "-").toLowerCase();
      await shareCsv(csv, exportFilename(adapter, slug));
      await (
        storageLocationGuid
          ? markStorageLocationCardsDownloaded(storageLocationGuid, scanIds)
          : markCollectionCardsDownloaded(onlyCollectionGuid, scanIds)
      ).catch((error) => console.error("Failed to mark cards downloaded:", error));
      await warnAboutUnmatchedExportCards(adapter, unmatchedCards, slug, t);
    },
    onSuccess: onExported ?? onFinished,
    onError: (error) => showToast({ message: errorMessageWithReason(t("export.failed"), error, t), tone: "destructive" }),
    onSettled: refresh,
  });

  return {
    isPending: run.isPending || exportCsv.isPending,
    foilOptions,
    exportAdapters,
    targetCollections,
    ruleGameGuid: hasSingleGame ? selectedGameGuids[0] : null,
    exportCsv: (exportRun: CardExportRun) => exportCsv.mutate(exportRun),
    setFoilType: (foilType: string | null) =>
      run.mutate({
        work: perCollection((collectionGuid, ids) => setCollectionCardsFoilType(collectionGuid, ids, foilType)),
        successMessage: t("cardBulk.updated", { count }),
      }),
    setCondition: (fields: CardConditionFields) =>
      run.mutate({
        work: perCollection((collectionGuid, ids) => setCollectionCardsCondition(collectionGuid, ids, fields)),
        successMessage: t("cardBulk.updated", { count }),
      }),
    setTag: (tag: CardTag, enabled: boolean) =>
      run.mutate({
        work: perCollection((collectionGuid, ids) =>
          setCollectionCardTags(collectionGuid, { scanIds: ids, tags: [tag], enabled }),
        ),
        successMessage: t("cardBulk.updated", { count }),
      }),
    moveToLocation: async (locationGuid: string, locationName: string) => {
      const confirmed = await confirmMoveToLocation({
        locationGuid,
        sourceLocationGuid: storageLocationGuid,
        sourceCollectionGuids: [...scanIdsByCollection.keys()],
      });
      if (!confirmed) return;
      run.mutate({
        work: () => moveCardsToStorageLocation(locationGuid, scanIds),
        successMessage: t("cardBulk.movedTo", { count, name: locationName }),
      });
    },
    moveToCollection: async (targetCollectionGuid: string, targetName: string) => {
      const confirmed = await confirmMoveToCollection({
        targetCollectionGuid,
        sourceCollectionGuids: [...scanIdsByCollection.keys()].filter(
          (collectionGuid) => collectionGuid !== targetCollectionGuid,
        ),
      });
      if (!confirmed) return;
      run.mutate({
        work: () =>
          Promise.all(
            [...scanIdsByCollection]
              .filter(([collectionGuid]) => collectionGuid !== targetCollectionGuid)
              .map(([collectionGuid, ids]) => moveCollectionCardsToCollection(collectionGuid, ids, targetCollectionGuid)),
          ),
        successMessage: t("cardBulk.movedTo", { count, name: targetName }),
      });
    },
    confirmRemoveFromLocation: () =>
      Alert.alert(t("cardBulk.removeFromLocationTitle", { count }), t("cardBulk.removeFromLocationDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("cardBulk.removeFromLocation"),
          style: "destructive",
          onPress: () =>
            run.mutate({
              work: () => removeCardsFromStorageLocations(scanIds),
              successMessage: t("cardBulk.removedFromLocation", { count }),
            }),
        },
      ]),
    confirmDelete: () =>
      Alert.alert(t("cardBulk.deleteTitle", { count }), t("cardBulk.deleteDescription"), [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("cardBulk.delete"),
          style: "destructive",
          onPress: () =>
            run.mutate({
              work: perCollection((collectionGuid, ids) => removeCollectionCards(collectionGuid, ids)),
              successMessage: t("recovery.cardsRemoved", { count }),
            }),
        },
      ]),
  };
}
