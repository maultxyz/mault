import {
  setCollectionCardTags,
  confirmCollectionCard,
  markCollectionCardReviewed,
  removeCollectionCard,
  setCollectionCardCondition,
  setCollectionCardLanguage,
  setCollectionCardStamp,
  setCollectionCardFoilType,
  updateCollectionCard,
} from "@/features/collections/api/collections";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  createStorageLocation,
  deleteStorageLocation,
  moveCardsToStorageLocation,
  moveCollectionToStorageLocation,
  removeCardFromStorageLocation,
  updateStorageLocation,
  createStorageLocationSeries,
  storageLocationKeys,
  storageLocationsQueryOptions,
} from "@/features/storage/api/storage-locations";
import type { CardDetailActions } from "@/lib/interfaces/cards";
import type {
  MoveCardsToLocationInput,
  MoveCollectionsToLocationInput,
  RemoveCardFromLocationInput,
} from "@/lib/interfaces/storage";
import { toast } from "@/lib/toast";
import { privateInventoryErrorMessage } from "@/lib/private-inventory-errors";
import { confirmMoveToLocationLeavingBusiness } from "@/features/storage/lib/private-moves";
import {
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
  withCardTags,
  type CardTag,
  type StorageLocationCreateResult,
  tokenBackReviewPatch,
} from "@magic-vault/shared";
import type {
  CardCondition,
  CardmarketCondition,
  PlayingCard,
  PlayingCardWithDistance,
  Result,
  StorageLocationSeriesInput,
  StorageLocationSeriesResult,
  StorageLocationSettingsInput,
  StorageLocationCard,
  StorageLocationCardContext,
  StorageLocationCardPage,
  StorageLocationSearchResult,
} from "@magic-vault/shared";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useStorageLocations({ withList = true } = {}) {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const listOptions = storageLocationsQueryOptions(activeOrg?.id);
  const {
    data: locations = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    ...listOptions,
    enabled: listOptions.enabled !== false && !!activeOrg?.id && withList,
  });
  const invalidateAll = () =>
    void queryClient.invalidateQueries({
      queryKey: storageLocationKeys.root(),
    });

  const applyResult = (result: Result<null>) => {
    if (!result.success) {
      toast.error(privateInventoryErrorMessage(result) ?? result.message ?? t("toasts.failed"));
      return false;
    }
    invalidateAll();
    return true;
  };

  const toastCreateFailure = (result: StorageLocationCreateResult<unknown>) =>
    toast.error(
      result.errorCode === STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE
        ? t("toasts.limitReached", { max: result.storageLocationLimit })
        : result.errorCode === STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE
          ? t("toasts.creationRateLimited", { max: result.storageLocationLimit })
          : (result.message ?? t("toasts.failed")),
    );

  const createMutation = useMutation({
    mutationFn: createStorageLocation,
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toastCreateFailure(result);
        return;
      }
      invalidateAll();
    },
    onError: () => toast.error(t("toasts.failed")),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      guid,
      input,
    }: {
      guid: string;
      input: StorageLocationSettingsInput;
    }) => updateStorageLocation(guid, input),
    onSuccess: applyResult,
    onError: () => toast.error(t("toasts.failed")),
  });

  const createSeriesMutation = useMutation({
    mutationFn: createStorageLocationSeries,
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toastCreateFailure(result);
        return;
      }
      invalidateAll();
      const { created, skippedNames } = result.data;
      toast.success(t("series.created", { count: created.length }));
      if (skippedNames.length > 0) {
        toast.info(
          t("series.skipped", {
            count: skippedNames.length,
            names: skippedNames.join(", "),
          }),
        );
      }
    },
    onError: () => toast.error(t("toasts.failed")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteStorageLocation,
    onSuccess: applyResult,
    onError: () => toast.error(t("toasts.failed")),
  });

  const create = async (
    input: StorageLocationSettingsInput,
  ): Promise<string | null> => {
    const result = await createMutation.mutateAsync(input).catch(() => null);
    return result?.success && result.data ? result.data.guid : null;
  };

  const update = async (
    guid: string,
    input: StorageLocationSettingsInput,
  ): Promise<boolean> => {
    const result = await updateMutation
      .mutateAsync({ guid, input })
      .catch(() => null);
    return !!result?.success;
  };

  const createSeries = async (
    input: StorageLocationSeriesInput,
  ): Promise<StorageLocationSeriesResult | null> => {
    const result = await createSeriesMutation
      .mutateAsync(input)
      .catch(() => null);
    return result?.success && result.data ? result.data : null;
  };

  const remove = async (guid: string): Promise<boolean> => {
    const result = await deleteMutation.mutateAsync(guid).catch(() => null);
    return !!result?.success;
  };

  return {
    locations,
    isLoading: withList && !!activeOrg && isPending,
    isError: withList && isError,
    refetch: () => void refetch(),
    isMutating:
      createMutation.isPending ||
      updateMutation.isPending ||
      createSeriesMutation.isPending ||
      deleteMutation.isPending,
    create,
    update,
    createSeries,
    remove,
  };
}

export function useMoveCardsToLocation() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();

  const mutation = useMutation({
    mutationFn: ({ guid, scanIds }: MoveCardsToLocationInput) =>
      moveCardsToStorageLocation(guid, scanIds),
    onSuccess: (result, { collectionGuid }) => {
      if (!result.success || !result.data) {
        toast.error(privateInventoryErrorMessage(result) ?? result.message ?? t("toasts.failed"));
        return;
      }
      if (!result.data.queuedJob) {
        toast.success(t("toasts.cardsMoved", { count: result.data.moved }));
      }
      void queryClient.invalidateQueries({
        queryKey: storageLocationKeys.root(),
      });
      if (collectionGuid) {
        void invalidateCollectionCards(queryClient, collectionGuid);
      }
    },
    onError: () => toast.error(t("toasts.failed")),
  });

  const moveCards = async (input: MoveCardsToLocationInput) => {
    const confirmed = await confirmMoveToLocationLeavingBusiness(queryClient, {
      orgId: activeOrg?.id,
      locationGuid: input.guid,
      sourceLocationGuid: input.sourceLocationGuid,
      sourceCollectionGuids: input.collectionGuid ? [input.collectionGuid] : [],
    });
    if (!confirmed) return false;
    const result = await mutation.mutateAsync(input).catch(() => null);
    return !!result?.success;
  };

  return { moveCards, isMoving: mutation.isPending };
}

export function useMoveCollectionsToLocation() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();

  const mutation = useMutation({
    mutationFn: async ({
      guid,
      collectionGuids,
    }: MoveCollectionsToLocationInput) => {
      let moved = 0;
      let queuedJobs = 0;
      for (const collectionGuid of collectionGuids) {
        const result = await moveCollectionToStorageLocation(
          guid,
          collectionGuid,
        );
        if (!result.success || !result.data) return { ...result, moved, queuedJobs };
        if (result.data.queuedJob) queuedJobs++;
        else moved += result.data.moved;
      }
      return { success: true, moved, queuedJobs };
    },
    onSuccess: (result, { collectionGuids }) => {
      if (!result.success) {
        toast.error(
          ("errorCode" in result ? privateInventoryErrorMessage(result) : null) ??
            (("message" in result && result.message) || t("toasts.failed")),
        );
      } else if (result.moved > 0 || result.queuedJobs === 0) {
        toast.success(t("toasts.cardsMoved", { count: result.moved }));
      }
      void queryClient.invalidateQueries({
        queryKey: storageLocationKeys.root(),
      });
      for (const collectionGuid of collectionGuids) {
        void invalidateCollectionCards(queryClient, collectionGuid);
      }
    },
    onError: () => toast.error(t("toasts.failed")),
  });

  const moveCollections = async (input: MoveCollectionsToLocationInput) => {
    const confirmed = await confirmMoveToLocationLeavingBusiness(queryClient, {
      orgId: activeOrg?.id,
      locationGuid: input.guid,
      sourceCollectionGuids: input.collectionGuids,
    });
    if (!confirmed) return false;
    const result = await mutation.mutateAsync(input).catch(() => null);
    return !!result?.success;
  };

  return { moveCollections, isMoving: mutation.isPending };
}

export function useRemoveCardFromLocation() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      locationGuid,
      scanId,
      collectionGuid,
      alsoRemoveFromCollection,
    }: RemoveCardFromLocationInput) => {
      if (!alsoRemoveFromCollection) {
        return removeCardFromStorageLocation(locationGuid, scanId);
      }
      if (!collectionGuid) {
        throw new Error(
          "Removing a card from its collection needs the collection.",
        );
      }
      return removeCollectionCard(collectionGuid, scanId);
    },
    onSuccess: (result, { collectionGuid, alsoRemoveFromCollection }) => {
      if (!result.success) {
        toast.error(result.message ?? t("toasts.failed"));
        return;
      }
      toast.success(
        t(
          alsoRemoveFromCollection
            ? "toasts.cardRemovedFromCollection"
            : "toasts.cardRemoved",
        ),
      );
      void queryClient.invalidateQueries({
        queryKey: storageLocationKeys.root(),
      });
      if (alsoRemoveFromCollection && collectionGuid) {
        void invalidateCollectionCards(queryClient, collectionGuid);
      }
    },
    onError: () => toast.error(t("toasts.failed")),
  });

  const removeCard = async (
    input: RemoveCardFromLocationInput,
  ): Promise<boolean> => {
    const result = await mutation.mutateAsync(input).catch(() => null);
    return !!result?.success;
  };

  return { removeCard, isRemoving: mutation.isPending };
}

function patchStoredCard(
  queryClient: QueryClient,
  entry: StorageLocationSearchResult,
  patch: Partial<StorageLocationCard>,
) {
  queryClient.setQueriesData<StorageLocationCardPage | null>(
    { queryKey: storageLocationKeys.cardPages(entry.locationGuid) },
    (data) =>
      data && {
        ...data,
        cards: data.cards.map((card) =>
          card.scanId === entry.scanId ? { ...card, ...patch } : card,
        ),
      },
  );
  queryClient.setQueriesData<StorageLocationCardContext | null>(
    { queryKey: storageLocationKeys.cardContexts(entry.locationGuid) },
    (data) =>
      data?.card.scanId === entry.scanId
        ? { ...data, card: { ...data.card, ...patch } }
        : data,
  );
}

function refreshStoredCard(
  queryClient: QueryClient,
  entry: StorageLocationSearchResult,
) {
  void queryClient.invalidateQueries({ queryKey: storageLocationKeys.root() });
  void invalidateCollectionCards(queryClient, entry.collectionGuid);
}

export function useCorrectStoredCard() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      card,
    }: {
      entry: StorageLocationSearchResult;
      card: PlayingCardWithDistance;
    }) => updateCollectionCard(entry.collectionGuid, entry.scanId, card),
    onMutate: ({ entry, card }) =>
      patchStoredCard(queryClient, entry, {
        card,
        corrected: true,
        reviewed: true,
      }),
    onSuccess: (result) => {
      if (!result.success)
        toast.error(result.message ?? t("toasts.correctFailed"));
    },
    onError: () => toast.error(t("toasts.correctFailed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  const correctCard = async (
    entry: StorageLocationSearchResult,
    card: PlayingCard,
  ): Promise<boolean> => {
    const result = await mutation
      .mutateAsync({ entry, card: { ...card, distance: 0, confidence: 1 } })
      .catch(() => null);
    return !!result?.success;
  };

  return { correctCard, isCorrecting: mutation.isPending };
}

export function useConfirmStoredCard() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (entry: StorageLocationSearchResult) =>
      confirmCollectionCard(entry.collectionGuid, entry.scanId),
    onMutate: (entry) =>
      patchStoredCard(queryClient, entry, { corrected: true, reviewed: true }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, entry) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    confirmCard: (entry: StorageLocationSearchResult) => mutation.mutate(entry),
  };
}

export function useMarkStoredCardReviewed() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (entry: StorageLocationSearchResult) =>
      markCollectionCardReviewed(entry.collectionGuid, entry.scanId),
    onMutate: (entry) =>
      patchStoredCard(queryClient, entry, { reviewed: true }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, entry) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    markReviewed: (entry: StorageLocationSearchResult) =>
      mutation.mutate(entry),
  };
}

export function useSetStoredCardFoilType() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      foilType,
    }: {
      entry: StorageLocationSearchResult;
      foilType: string | null;
    }) =>
      setCollectionCardFoilType(
        entry.collectionGuid,
        entry.scanId,
        foilType != null,
        foilType,
      ),
    onMutate: ({ entry, foilType }) =>
      patchStoredCard(queryClient, entry, {
        isFoil: foilType != null,
        foilType,
      }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    setFoilType: (
      entry: StorageLocationSearchResult,
      foilType: string | null,
    ) => mutation.mutate({ entry, foilType }),
  };
}

export function useSetStoredCardCondition() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      condition,
      cardmarketCondition,
    }: {
      entry: StorageLocationSearchResult;
      condition: CardCondition;
      cardmarketCondition: CardmarketCondition | null;
    }) =>
      setCollectionCardCondition(entry.collectionGuid, entry.scanId, condition, cardmarketCondition),
    onMutate: ({ entry, condition, cardmarketCondition }) =>
      patchStoredCard(queryClient, entry, { condition, cardmarketCondition }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    setCondition: (
      entry: StorageLocationSearchResult,
      condition: CardCondition,
      cardmarketCondition: CardmarketCondition | null = null,
    ) => mutation.mutate({ entry, condition, cardmarketCondition }),
  };
}

export function useSetStoredCardLanguage() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      language,
    }: {
      entry: StorageLocationSearchResult;
      language: string;
    }) =>
      setCollectionCardLanguage(entry.collectionGuid, entry.scanId, language),
    onMutate: ({ entry, language }) =>
      patchStoredCard(queryClient, entry, { language }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    setLanguage: (entry: StorageLocationSearchResult, language: string) =>
      mutation.mutate({ entry, language }),
  };
}

export function useSetStoredCardStamp() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      stamp,
    }: {
      entry: StorageLocationSearchResult;
      stamp: string | null;
    }) => setCollectionCardStamp(entry.collectionGuid, entry.scanId, stamp),
    onMutate: ({ entry, stamp }) =>
      patchStoredCard(queryClient, entry, {
        stamp,
        ...tokenBackReviewPatch(entry.card, stamp),
      }),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    setStamp: (entry: StorageLocationSearchResult, stamp: string | null) =>
      mutation.mutate({ entry, stamp }),
  };
}

export function useSetStoredCardTags() {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      entry,
      tags,
      enabled,
    }: {
      entry: StorageLocationSearchResult;
      tags: CardTag[];
      enabled: boolean;
    }) =>
      setCollectionCardTags(entry.collectionGuid, {
        scanIds: [entry.scanId],
        tags,
        enabled,
      }),
    onMutate: ({ entry, tags, enabled }) =>
      patchStoredCard(queryClient, entry, withCardTags({}, tags, enabled)),
    onSuccess: (result) => {
      if (!result.success) toast.error(result.message ?? t("toasts.failed"));
    },
    onError: () => toast.error(t("toasts.failed")),
    onSettled: (_result, _error, { entry }) =>
      refreshStoredCard(queryClient, entry),
  });

  return {
    setTags: (
      entry: StorageLocationSearchResult,
      tags: CardTag[],
      enabled: boolean,
    ) => mutation.mutate({ entry, tags, enabled }),
  };
}

export function useStoredCardActions(
  entry: StorageLocationSearchResult | null,
): CardDetailActions {
  const { correctCard } = useCorrectStoredCard();
  const { confirmCard } = useConfirmStoredCard();
  const { markReviewed } = useMarkStoredCardReviewed();
  const { setFoilType } = useSetStoredCardFoilType();
  const { setCondition } = useSetStoredCardCondition();
  const { setLanguage } = useSetStoredCardLanguage();
  const { setStamp } = useSetStoredCardStamp();
  const { setTags } = useSetStoredCardTags();

  return {
    correctCard: (_scanId, card) => {
      if (entry) void correctCard(entry, card);
    },
    confirmCard: () => {
      if (entry) confirmCard(entry);
    },
    markCardReviewed: () => {
      if (entry) markReviewed(entry);
    },
    setCardFoilType: (_scanId, foilType) => {
      if (entry) setFoilType(entry, foilType);
    },
    setCardStamp: (_scanId, stamp) => {
      if (entry) setStamp(entry, stamp);
    },
    setCardCondition: (_scanId, condition, cardmarketCondition) => {
      if (entry) setCondition(entry, condition, cardmarketCondition ?? null);
    },
    setCardLanguage: (_scanId, language) => {
      if (entry) setLanguage(entry, language);
    },
    setCardTags: (_scanId, tags, enabled) => {
      if (entry) setTags(entry, tags, enabled);
    },
  };
}
