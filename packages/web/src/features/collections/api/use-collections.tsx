import { privateInventoryErrorMessage } from "@/lib/private-inventory-errors";
import {
  activateSet as activateSetFn,
  binsQueryOptions,
  createSet as createSetFn,
} from "@/features/bins/api/sort-bins";
import { billingKeys } from "@/features/billing/api/billing";
import { useModuleCount } from "@/features/calibration/api/use-module-count";
import {
  activateCollection as activateCollectionFn,
  clearCollectionCards,
  collectionsQueryOptions,
  createCollection as createCollectionFn,
  deleteCollection as deleteCollectionFn,
  updateCollection as updateCollectionFn,
} from "@/features/collections/api/collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { useStation, useStations } from "@/features/scanner/api/use-stations";
import {
  computeBinCount,
  type EditCollectionFormValues,
  createDefaultCatchAllOnlyBins,
  type BinSet,
  type Collection,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import type {
  CollectionsContextValue,
  CreateCollectionRequest,
} from "@/lib/interfaces/collections";

const CollectionsContext = createContext<CollectionsContextValue | null>(null);

export function CollectionsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation("collections");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const moduleCount = useModuleCount();
  const {
    data: collections = [],
    isPending: isLoading,
    isError,
    refetch,
  } = useQuery({
    ...collectionsQueryOptions,
    enabled: !!activeOrg,
  });

  const { station, isLive } = useStation();
  const stationToast = useStationToast();
  const { stations, claimStationCollection, isStationLive } = useStations();
  const activeGuid = station.collectionGuid;

  const setActiveGuid = useCallback(
    (guid: string | null) => {
      const claimed = claimStationCollection(station.id, guid);
      if (!claimed) stationToast.error(t("errors.openInAnotherSorter"));
      return claimed;
    },
    [claimStationCollection, station.id, stationToast, t],
  );

  useEffect(() => {
    if (
      activeGuid &&
      collections.length > 0 &&
      !collections.find((c) => c.guid === activeGuid)
    ) {
      setActiveGuid(null);
    }
  }, [collections, activeGuid, setActiveGuid]);

  const activeCollection = useMemo(() => {
    const taken = new Set(
      stations
        .filter((s) => s.id !== station.id && isStationLive(s.id))
        .map((s) => s.collectionGuid),
    );
    if (activeGuid && !taken.has(activeGuid)) {
      const found = collections.find((c) => c.guid === activeGuid);
      if (found) return found;
    }
    return collections.find((c) => !taken.has(c.guid)) ?? null;
  }, [collections, activeGuid, stations, station.id, isStationLive]);

  useEffect(() => {
    if (isLive && activeCollection && activeGuid !== activeCollection.guid) {
      claimStationCollection(station.id, activeCollection.guid);
    }
  }, [
    isLive,
    activeGuid,
    activeCollection,
    claimStationCollection,
    station.id,
  ]);

  function setCollections(data: Collection[]) {
    queryClient.setQueryData(["collections"], data);
  }

  const createMutation = useMutation({
    mutationFn: (values: CreateCollectionRequest) =>
      createCollectionFn(values),
    onSuccess: async (r, { name }) => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.root() });
      if (!r.success) {
        toast.error(r.message || t("errors.createFailed"));
        return;
      }
      if (r.data) {
        setCollections(r.data);
        const created = r.data.find((c) => c.isActive);
        if (created) setActiveGuid(created.guid);

        if (created?.sortsByGame) {
          const freshSets: BinSet[] = await queryClient.fetchQuery({
            ...binsQueryOptions,
            staleTime: 0,
          });
          const gameSortPreset =
            freshSets.find((set) => !set.game && set.isActive) ??
            freshSets.find((set) => !set.game);
          if (gameSortPreset && !gameSortPreset.isActive) {
            const activateResult = await activateSetFn(gameSortPreset.guid);
            if (activateResult.success && activateResult.data) {
              queryClient.setQueryData(binsQueryOptions.queryKey, activateResult.data);
            }
          }
          return;
        }
        const gameGuid = created?.game?.guid;
        const existingSets: BinSet[] =
          await queryClient.ensureQueryData(binsQueryOptions);
        const sameGameSet = existingSets.find(
          (s) => (s.game?.guid ?? undefined) === gameGuid,
        );
        if (!sameGameSet) {
          const binsResult = await createSetFn(
            name,
            createDefaultCatchAllOnlyBins(computeBinCount(moduleCount)),
            gameGuid,
          );
          if (binsResult.success && binsResult.data) {
            queryClient.setQueryData(binsQueryOptions.queryKey, binsResult.data);
          }
        } else {
          const activateResult = await activateSetFn(sameGameSet.guid);
          if (activateResult.success && activateResult.data) {
            queryClient.setQueryData(binsQueryOptions.queryKey, activateResult.data);
          }
        }
      }
    },
    onError: () => toast.error(t("errors.createFailed")),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      guid,
      values,
    }: {
      guid: string;
      values: EditCollectionFormValues;
    }) => updateCollectionFn(guid, values),
    onMutate: async ({ guid, values }) => {
      await queryClient.cancelQueries({ queryKey: ["collections"] });
      const previous = queryClient.getQueryData<Collection[]>(["collections"]);
      if (previous) {
        setCollections(
          previous.map((c) => (c.guid === guid ? { ...c, ...values } : c)),
        );
      }
      return { previous };
    },
    onSuccess: (r, _variables, context) => {
      if (r.success && r.data) {
        setCollections(r.data);
        return;
      }
      if (context?.previous) setCollections(context.previous);
      toast.error(privateInventoryErrorMessage(r) ?? (r.message || t("errors.renameFailed")));
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) setCollections(context.previous);
      toast.error(t("errors.renameFailed"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCollectionFn,
    onMutate: async (guid: string) => {
      await queryClient.cancelQueries({ queryKey: ["collections"] });
      const previous = queryClient.getQueryData<Collection[]>(["collections"]);
      if (previous) setCollections(previous.filter((c) => c.guid !== guid));
      return { previous };
    },
    onSuccess: (r, _guid, context) => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.root() });
      if (r.success && r.data) {
        setCollections(r.data);
        return;
      }
      if (context?.previous) setCollections(context.previous);
      toast.error(r.message || t("errors.deleteFailed"));
    },
    onError: (_error, _guid, context) => {
      if (context?.previous) setCollections(context.previous);
      toast.error(t("errors.deleteFailed"));
    },
  });

  const emptyMutation = useMutation({
    mutationFn: clearCollectionCards,
    onSuccess: (r, guid) => {
      if (r.success) {
        setCollections(
          collections.map((c) =>
            c.guid === guid
              ? { ...c, cardCount: 0, previewImages: [], updatedAt: new Date() }
              : c,
          ),
        );
        return;
      }
      toast.error(r.message || t("errors.emptyFailed"));
    },
    onError: () => toast.error(t("errors.emptyFailed")),
  });

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    emptyMutation.isPending;

  const createCollectionAsync = createMutation.mutateAsync;
  const updateCollectionAsync = updateMutation.mutateAsync;
  const deleteCollectionAsync = deleteMutation.mutateAsync;
  const emptyCollectionAsync = emptyMutation.mutateAsync;

  const create = useCallback(
    async (values: CreateCollectionRequest) => {
      const result = await createCollectionAsync(values);
      if (!result.success) return null;
      return result.data?.find((collection) => collection.isActive) ?? null;
    },
    [createCollectionAsync],
  );

  const update = useCallback(
    async (guid: string, values: EditCollectionFormValues) => {
      await updateCollectionAsync({ guid, values });
    },
    [updateCollectionAsync],
  );

  const activate = useCallback(
    async (guid: string) => {
      if (!setActiveGuid(guid)) return;
      activateCollectionFn(guid).catch(() => {});
    },
    [setActiveGuid],
  );

  const remove = useCallback(
    async (guid: string) => {
      const result = await deleteCollectionAsync(guid).catch(() => null);
      return !!result?.success;
    },
    [deleteCollectionAsync],
  );

  const empty = useCallback(
    async (guid: string) => {
      const result = await emptyCollectionAsync(guid).catch(() => null);
      return !!result?.success;
    },
    [emptyCollectionAsync],
  );

  const refetchCollections = useCallback(() => void refetch(), [refetch]);

  const contextValue = useMemo<CollectionsContextValue>(
    () => ({
      collections,
      activeCollection,
      isLoading,
      isError,
      refetch: refetchCollections,
      isActivating: false,
      isMutating,
      createCollection: create,
      updateCollection: update,
      activateCollection: activate,
      deleteCollection: remove,
      emptyCollection: empty,
    }),
    [
      collections,
      activeCollection,
      isLoading,
      isError,
      refetchCollections,
      isMutating,
      create,
      update,
      activate,
      remove,
      empty,
    ],
  );

  return <CollectionsContext value={contextValue}>{children}</CollectionsContext>;
}

export function useOptionalActiveCollection() {
  return useContext(CollectionsContext)?.activeCollection ?? null;
}

export function useCollections() {
  const context = useContext(CollectionsContext);
  if (!context) {
    throw new Error("useCollections must be used within a CollectionsProvider");
  }
  return context;
}
