import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  BulkJobQueued,
  StorageLocationCardReference,
  CardStorageLocation,
  CollectionCardsQuery,
  PagedList,
  Result,
  StorageLocation,
  StorageLocationCardContext,
  StorageLocationCardPage,
  StorageLocationCardsSummary,
  StorageLocationExportSummary,
  StorageLocationSearchResult,
  PickListEntryInput,
  StoragePickList,
  StorageRemoveCardsResult,
  StorageLocationSeriesInput,
  StorageLocationSeriesResult,
  StorageLocationSettingsInput,
  StorageLocationBulkResult,
  StorageLocationBulkUpdateInput,
  StorageLabelLink,
  StorageLocationCreateResult,
} from "@magic-vault/shared";
import {
  STORAGE_CARDS_PAGE_SIZE_MAX,
  STORAGE_LOCATION_SORT_PARAM,
} from "@magic-vault/shared";
import { LIBRARY_NAV_ITEMS_PER_GROUP } from "@/lib/constants/nav";
import { RECENT_STORAGE_LOCATIONS_SORT } from "@/lib/constants/storage";
import { cardsQueryParams } from "@/features/collections/api/collection-cards";
import { loadThroughCardDetails } from "@/features/collections/api/card-details";
import { pageRequestParams } from "@/lib/api/page-request";
import { announceQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import type { PageRequest } from "@/lib/interfaces/pagination";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

export const storageLocationKeys = {
  root: () => ["storage-locations"] as const,
  list: (orgId: string | undefined) =>
    [...storageLocationKeys.root(), orgId] as const,
  page: (orgId: string | undefined, request: PageRequest) =>
    [...storageLocationKeys.root(), "page", orgId, request] as const,
  recent: (orgId: string | undefined) =>
    [...storageLocationKeys.root(), "recent", orgId] as const,
  location: (guid: string | undefined) =>
    [...storageLocationKeys.root(), "location", guid] as const,
  cards: (guid: string | undefined) =>
    [...storageLocationKeys.root(), "cards", guid] as const,
  cardPages: (guid: string | undefined) =>
    [...storageLocationKeys.cards(guid), "page"] as const,
  cardPage: (
    guid: string | undefined,
    query: CollectionCardsQuery,
    page: number,
    pageSize: number,
  ) => [...storageLocationKeys.cardPages(guid), query, page, pageSize] as const,
  summary: (guid: string | undefined) =>
    [...storageLocationKeys.cards(guid), "summary"] as const,
  unreviewedCards: (guid: string | undefined) =>
    [...storageLocationKeys.cards(guid), "unreviewed"] as const,
  cardContexts: (guid: string | undefined) =>
    [...storageLocationKeys.cards(guid), "context"] as const,
  cardContext: (
    guid: string | undefined,
    scanId: string | undefined,
    unreviewedOnly: boolean,
    query: CollectionCardsQuery,
  ) =>
    [
      ...storageLocationKeys.cardContexts(guid),
      scanId,
      unreviewedOnly,
      query,
    ] as const,
  export: (guid: string | undefined) =>
    [...storageLocationKeys.root(), "export", guid] as const,
  card: (scanId: string | undefined) =>
    [...storageLocationKeys.root(), "card", scanId] as const,
  search: (query: string) =>
    [...storageLocationKeys.root(), "search", query] as const,
  pickList: (orgId: string | undefined, entries: PickListEntryInput[]) =>
    [...storageLocationKeys.root(), "pick-list", orgId, entries] as const,
  verifyCards: (guid: string | undefined) =>
    [...storageLocationKeys.root(), "verify-cards", guid] as const,
};

export const storageVerifyCardsQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: storageLocationKeys.verifyCards(guid),
    queryFn: () =>
      apiGet<Result<StorageLocationSearchResult[]>>(
        `/api/storage-locations/${guid}/cards/verify`,
      ).then((r) => {
        if (!r.success || !r.data) throw new Error(r.message);
        return r.data;
      }),
    enabled: !!guid,
  });

export const storagePickListQueryOptions = (
  orgId: string | undefined,
  entries: PickListEntryInput[],
) =>
  queryOptions({
    queryKey: storageLocationKeys.pickList(orgId, entries),
    queryFn: () =>
      apiPost<Result<StoragePickList>>("/api/storage-locations/pick-list", {
        entries,
      }).then((r) => {
        if (!r.success || !r.data) throw new Error(r.message);
        return r.data;
      }),
    enabled: !!orgId && entries.length > 0,
    placeholderData: keepPreviousData,
  });

export async function removeCardsFromStorageLocations(
  scanIds: string[],
): Promise<Result<StorageRemoveCardsResult>> {
  return announceQueuedBulkJob(
    await apiPost<Result<StorageRemoveCardsResult>>("/api/storage-locations/remove-cards", {
      scanIds,
      canRunInBackground: true,
    }),
  );
}

export const storageSearchQueryOptions = (query: string) =>
  queryOptions({
    queryKey: storageLocationKeys.search(query),
    queryFn: () =>
      apiGet<Result<StorageLocationSearchResult[]>>(
        `/api/storage-locations/search?q=${encodeURIComponent(query)}`,
      ).then((r) => r.data ?? []),
    enabled: !!query,
    placeholderData: (previous) => previous,
  });

export const storageLocationsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: storageLocationKeys.list(orgId),
    queryFn: () =>
      apiGet<Result<StorageLocation[]>>("/api/storage-locations").then(
        (r) => r.data ?? [],
      ),
    enabled: !!orgId,
  });

export const storageLocationPageQueryOptions = (
  orgId: string | undefined,
  request: PageRequest,
) =>
  queryOptions({
    queryKey: storageLocationKeys.page(orgId, request),
    queryFn: () =>
      apiGet<Result<PagedList<StorageLocation>>>(
        `/api/storage-locations/page?${pageRequestParams(request)}`,
      ).then((r) => r.data ?? null),
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  });

export const recentStorageLocationsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: storageLocationKeys.recent(orgId),
    queryFn: () =>
      apiGet<Result<PagedList<StorageLocation>>>(
        `/api/storage-locations/page?${new URLSearchParams({
          limit: String(LIBRARY_NAV_ITEMS_PER_GROUP),
          page: "1",
          [STORAGE_LOCATION_SORT_PARAM]: RECENT_STORAGE_LOCATIONS_SORT,
        })}`,
      ).then((r) => r.data?.items ?? []),
    enabled: !!orgId,
  });

export const storageLocationQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: storageLocationKeys.location(guid),
    queryFn: () =>
      apiGet<Result<StorageLocation>>(`/api/storage-locations/${guid}`).then(
        (r) => r.data ?? null,
      ),
    enabled: !!guid,
  });

export const storageLocationCardPageQueryOptions = (
  guid: string | undefined,
  query: CollectionCardsQuery,
  page: number,
  pageSize: number,
) =>
  queryOptions({
    queryKey: storageLocationKeys.cardPage(guid, query, page, pageSize),
    queryFn: () =>
      apiGet<Result<StorageLocationCardPage>>(
        `/api/storage-locations/${guid}/cards/page?${cardsQueryParams(query, { page: String(page), limit: String(pageSize) })}`,
      ).then((r) => r.data ?? null),
    enabled: !!guid,
    placeholderData: (previous) => previous,
  });

export function loadStorageLocationCardReferences(
  guid: string,
  query: CollectionCardsQuery,
): Promise<StorageLocationCardReference[]> {
  return apiGet<Result<StorageLocationCardReference[]>>(
    `/api/storage-locations/${guid}/cards/ids?${cardsQueryParams(query)}`,
  ).then((r) => {
    if (!r.success || !r.data) throw new Error(r.message);
    return r.data;
  });
}

export function fetchStorageUnreviewedCardsPage(
  guid: string,
  page: number,
): Promise<StorageLocationCardPage> {
  return apiGet<Result<StorageLocationCardPage>>(
    `/api/storage-locations/${guid}/cards/page?page=${page}&limit=${STORAGE_CARDS_PAGE_SIZE_MAX}&unreviewedOnly=true`,
  ).then((r) => {
    if (!r.success || !r.data) throw new Error(r.message);
    return r.data;
  });
}

export const storageLocationUnreviewedCardsQueryOptions = (
  guid: string | undefined,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: storageLocationKeys.unreviewedCards(guid),
    queryFn: () =>
      apiGet<Result<StorageLocationCardPage>>(
        `/api/storage-locations/${guid}/cards/page?page=1&unreviewedOnly=true`,
      ).then((r) => r.data ?? null),
    enabled: !!guid && enabled,
  });

export async function fetchStorageLocationUnreviewedCardPage(
  guid: string,
  page: number,
): Promise<StorageLocationCardPage["cards"]> {
  const requestedPage = page + 1;
  const result = await apiGet<Result<StorageLocationCardPage>>(
    `/api/storage-locations/${guid}/cards/page?page=${requestedPage}&unreviewedOnly=true`,
  );
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data.page === requestedPage ? result.data.cards : [];
}

export const storageLocationCardContextQueryOptions = (
  guid: string | undefined,
  scanId: string | undefined,
  unreviewedOnly: boolean,
  query: CollectionCardsQuery = ALL_CARDS_QUERY,
) =>
  queryOptions({
    queryKey: storageLocationKeys.cardContext(
      guid,
      scanId,
      unreviewedOnly,
      query,
    ),
    queryFn: () =>
      apiGet<Result<StorageLocationCardContext | null>>(
        `/api/storage-locations/${guid}/cards/${scanId}/context?${cardsQueryParams(
          query,
          unreviewedOnly ? { unreviewedOnly: "true" } : {},
        )}`,
      ).then((r) => r.data ?? null),
    enabled: !!guid && !!scanId,
  });

export const storageLocationCardsSummaryQueryOptions = (
  guid: string | undefined,
) =>
  queryOptions({
    queryKey: storageLocationKeys.summary(guid),
    queryFn: () =>
      apiGet<Result<StorageLocationCardsSummary>>(
        `/api/storage-locations/${guid}/cards/summary`,
      ).then((r) => r.data ?? null),
    enabled: !!guid,
  });

export function fetchNextUnreviewedStorageCard(
  guid: string,
): Promise<string | null> {
  return apiGet<Result<string | null>>(
    `/api/storage-locations/${guid}/cards/next-unreviewed`,
  ).then((r) => r.data ?? null);
}

export const storageLocationExportSummaryQueryOptions = (
  guid: string | undefined,
  enabled: boolean,
) =>
  queryOptions({
    queryKey: storageLocationKeys.export(guid),
    queryFn: () =>
      apiGet<Result<StorageLocationExportSummary>>(
        `/api/storage-locations/${guid}/cards/export-summary`,
      ).then((r) => r.data ?? { gameKeys: [], scanIds: [] }),
    enabled: !!guid && enabled,
  });

export const cardStorageLocationQueryOptions = (
  collectionGuid: string | undefined,
  scanId: string | undefined,
) =>
  queryOptions({
    queryKey: storageLocationKeys.card(scanId),
    queryFn: (context) =>
      loadThroughCardDetails(
        context,
        collectionGuid,
        scanId,
        (details) => details.location,
        () =>
          apiGet<Result<CardStorageLocation | null>>(
            `/api/collections/${collectionGuid}/cards/${scanId}/location`,
          ).then((r) => r.data ?? null),
      ),
    enabled: !!collectionGuid && !!scanId,
  });

export function createStorageLocation(
  input: StorageLocationSettingsInput,
): Promise<StorageLocationCreateResult<{ guid: string }>> {
  return apiPost("/api/storage-locations", input);
}

export function createStorageLocationSeries(
  input: StorageLocationSeriesInput,
): Promise<StorageLocationCreateResult<StorageLocationSeriesResult>> {
  return apiPost("/api/storage-locations/series", input);
}

export async function moveCardsToStorageLocation(
  guid: string,
  scanIds: string[],
): Promise<Result<{ moved: number } & BulkJobQueued>> {
  return announceQueuedBulkJob(
    await apiPost<Result<{ moved: number } & BulkJobQueued>>(
      `/api/storage-locations/${guid}/cards`,
      { scanIds },
    ),
  );
}

export function markStorageLocationCardsDownloaded(
  guid: string,
  scanIds: string[],
): Promise<Result<null>> {
  return apiPost(`/api/storage-locations/${guid}/cards/mark-downloaded`, {
    scanIds,
  });
}

export async function moveCollectionToStorageLocation(
  guid: string,
  collectionGuid: string,
): Promise<Result<{ moved: number } & BulkJobQueued>> {
  return announceQueuedBulkJob(
    await apiPost<Result<{ moved: number } & BulkJobQueued>>(
      `/api/storage-locations/${guid}/cards/from-collection`,
      { collectionGuid },
    ),
  );
}

export function updateStorageLocation(
  guid: string,
  input: StorageLocationSettingsInput,
): Promise<Result<null>> {
  return apiPut(`/api/storage-locations/${guid}`, input);
}

export function removeCardFromStorageLocation(
  guid: string,
  scanId: string,
): Promise<Result<null>> {
  return apiDelete(`/api/storage-locations/${guid}/cards/${scanId}`);
}

export function bulkUpdateStorageLocations(
  input: StorageLocationBulkUpdateInput,
): Promise<Result<StorageLocationBulkResult>> {
  return apiPost("/api/storage-locations/bulk-update", input);
}

export function bulkDeleteStorageLocations(
  locationGuids: string[],
): Promise<Result<StorageLocationBulkResult>> {
  return apiPost("/api/storage-locations/bulk-delete", { locationGuids });
}

export async function ensureStorageLabelLinks(locationGuids: string[]): Promise<StorageLabelLink[]> {
  const result = await apiPost<Result<StorageLabelLink[]>>("/api/storage-locations/label-links", {
    locationGuids,
  });
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export function deleteStorageLocation(guid: string): Promise<Result<null>> {
  return apiDelete(`/api/storage-locations/${guid}`);
}
