import { privateInventoryError } from "@/lib/private-inventory-errors";
import { infiniteQueryOptions, queryOptions, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import type {
  BulkJobQueued,
  CardStorageLocation,
  CollectionCardsQuery,
  MoveByRulesRequest,
  MoveByRulesResult,
  PagedList,
  PickListEntryInput,
  StoragePickList,
  StorageRemoveCardsResult,
  Result,
  StorageLabelLink,
  StorageLocation,
  StorageLocationCard,
  StorageLocationCardContext,
  StorageLocationCardPage,
  StorageLocationCardReference,
  StorageLocationCardsSummary,
  CardExportFile,
  StorageLocationCsvExportRequest,
  StorageLocationExportSummary,
  StorageLocationBulkResult,
  StorageLocationBulkUpdateInput,
  StorageLocationSearchResult,
  StorageLocationSeriesInput,
  StorageLocationSeriesResult,
  StorageLocationSettingsInput,
} from "@magic-vault/shared";
import {
  MOVE_BY_RULES_PATH,
  STORAGE_LOCATION_SORT_PARAM,
  STORAGE_LOCATION_SORTS,
  STORAGE_LOCATION_SUMMARY_PARAM,
  throwIfStorageLocationLimitReached,
  type StorageLocationPage,
  type StorageLocationSort,
  type StorageLocationCreateResult,
} from "@magic-vault/shared";
import { collectionCardsQueryParams } from "@/features/collections/api/collection-cards";
import { collectionCardDetailKeys, loadThroughCardDetails } from "@/features/collections/api/card-details";
import { downloadCardCsv } from "@/features/cards/lib/download-card-csv";
import { apiDelete, apiGet, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";
import { STORAGE_LOCATIONS_PAGE_SIZE } from "@/lib/constants/storage";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

function check(result: { success: boolean; message?: string; errorCode?: string }): void {
  if (!result.success) {
    throw privateInventoryError(result) ?? new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
  }
}

export const storageLocationsPageQueryOptions = (orgId: string | null, sort: StorageLocationSort = "name") =>
  infiniteQueryOptions({
    queryKey: ["storage-locations", orgId, "page", sort] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<StorageLocationPage>>(
          `/api/storage-locations/page?${new URLSearchParams({
            page: String(pageParam),
            limit: String(STORAGE_LOCATIONS_PAGE_SIZE),
            [STORAGE_LOCATION_SORT_PARAM]: sort,
            [STORAGE_LOCATION_SUMMARY_PARAM]: String(pageParam === 1),
          })}`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled: !!orgId,
  });

export const storageLocationsQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: ["storage-locations", orgId, "all"] as const,
    queryFn: () => unwrapOr(apiGet<Result<StorageLocation[]>>("/api/storage-locations"), []),
    enabled: !!orgId && enabled,
  });

export const storageLocationQueryOptions = (guid: string) =>
  queryOptions({
    queryKey: ["storage-locations", "location", guid] as const,
    queryFn: () => unwrapOr(apiGet<Result<StorageLocation | null>>(`/api/storage-locations/${guid}`), null),
  });

export function cachedStorageLocation(
  queryClient: QueryClient,
  orgId: string | null,
  guid: string,
): StorageLocation | undefined {
  const pagedLocations = STORAGE_LOCATION_SORTS.flatMap(
    (sort) =>
      queryClient
        .getQueryData<InfiniteData<PagedList<StorageLocation>>>(storageLocationsPageQueryOptions(orgId, sort).queryKey)
        ?.pages.flatMap((page) => page.items) ?? [],
  );
  const allLocations = queryClient.getQueryData<StorageLocation[]>(storageLocationsQueryOptions(orgId, true).queryKey) ?? [];
  return [...pagedLocations, ...allLocations].find((location) => location.guid === guid);
}

export const storageLocationCardsPageQueryOptions = (guid: string, query: CollectionCardsQuery) =>
  infiniteQueryOptions({
    queryKey: ["storage-locations", "cards-page", guid, query] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<StorageLocationCardPage>>(
          `/api/storage-locations/${guid}/cards/page?${collectionCardsQueryParams(query, pageParam)}`,
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });

export function loadStorageLocationCardReferences(
  guid: string,
  query: CollectionCardsQuery,
): Promise<StorageLocationCardReference[]> {
  const params = new URLSearchParams(collectionCardsQueryParams(query, 0));
  params.delete("page");
  return unwrap(apiGet<Result<StorageLocationCardReference[]>>(`/api/storage-locations/${guid}/cards/ids?${params}`));
}

export const storagePickListQueryOptions = (orgId: string | null, entries: PickListEntryInput[]) =>
  queryOptions({
    queryKey: ["storage-locations", "pick-list", orgId, entries] as const,
    queryFn: () => unwrap(apiPost<Result<StoragePickList>>("/api/storage-locations/pick-list", { entries })),
    enabled: !!orgId && entries.length > 0,
  });

export const storageVerifyCardsQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: ["storage-locations", "verify-cards", guid] as const,
    queryFn: () =>
      unwrap(apiGet<Result<StorageLocationSearchResult[]>>(`/api/storage-locations/${guid}/cards/verify`)),
    enabled: !!guid,
  });

export function removeCardsFromStorageLocations(scanIds: string[]): Promise<StorageRemoveCardsResult> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<StorageRemoveCardsResult>>("/api/storage-locations/remove-cards", {
        scanIds,
        canRunInBackground: true,
      }),
    ),
  );
}

export const storageLocationCardsSummaryQueryOptions = (guid: string) =>
  queryOptions({
    queryKey: ["storage-locations", "cards-summary", guid] as const,
    queryFn: () => unwrap(apiGet<Result<StorageLocationCardsSummary>>(`/api/storage-locations/${guid}/cards/summary`)),
  });

export const storageLocationCardContextQueryOptions = (guid: string, scanId: string, enabled: boolean) =>
  queryOptions({
    queryKey: ["storage-locations", "card-context", guid, scanId] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<StorageLocationCardContext | null>>(
          `/api/storage-locations/${guid}/cards/${scanId}/context?unreviewedOnly=true`,
        ),
        null,
      ),
    enabled,
  });

export async function fetchFirstUnreviewedStorageCard(guid: string): Promise<StorageLocationCard | null> {
  const page = await unwrap(
    apiGet<Result<StorageLocationCardPage>>(`/api/storage-locations/${guid}/cards/page?page=1&limit=1&unreviewedOnly=true`),
  );
  return page.cards[0] ?? null;
}

export const storageLocationExportSummaryQueryOptions = (guid: string, enabled: boolean) =>
  queryOptions({
    queryKey: ["storage-locations", "export-summary", guid] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<StorageLocationExportSummary>>(`/api/storage-locations/${guid}/cards/export-summary`),
        { gameKeys: [], scanIds: [] },
      ),
    enabled,
  });

export function downloadStorageLocationCsv(guid: string, request: StorageLocationCsvExportRequest): Promise<CardExportFile> {
  return downloadCardCsv(`/api/storage-locations/${guid}/cards/csv-export`, request);
}

export const storageSearchQueryOptions = (query: string) =>
  queryOptions({
    queryKey: ["storage-locations", "search", query] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<StorageLocationSearchResult[]>>(`/api/storage-locations/search?q=${encodeURIComponent(query)}`),
        [],
      ),
    enabled: !!query,
    placeholderData: (previous) => previous,
  });

export const cardStorageLocationQueryOptions = (collectionGuid: string, scanId: string) =>
  queryOptions({
    queryKey: collectionCardDetailKeys.location(scanId),
    queryFn: (context) =>
      loadThroughCardDetails(
        context,
        collectionGuid,
        scanId,
        (details) => details.location,
        () =>
          unwrapOr(
            apiGet<Result<CardStorageLocation | null>>(`/api/collections/${collectionGuid}/cards/${scanId}/location`),
            null,
          ),
      ),
  });

export async function createStorageLocation(input: StorageLocationSettingsInput): Promise<{ guid: string }> {
  const result = await apiPost<StorageLocationCreateResult<{ guid: string }>>("/api/storage-locations", input);
  throwIfStorageLocationLimitReached(result);
  return unwrap(Promise.resolve(result));
}

export function moveCollectionToStorageLocation(
  guid: string,
  collectionGuid: string,
): Promise<{ moved: number } & BulkJobQueued> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<{ moved: number } & BulkJobQueued>>(`/api/storage-locations/${guid}/cards/from-collection`, {
        collectionGuid,
      }),
    ),
  );
}

export async function updateStorageLocation(guid: string, input: StorageLocationSettingsInput): Promise<void> {
  check(await apiPut<Result<unknown>>(`/api/storage-locations/${guid}`, input));
}

export async function createStorageLocationSeries(
  input: StorageLocationSeriesInput,
): Promise<StorageLocationSeriesResult> {
  const result = await apiPost<StorageLocationCreateResult<StorageLocationSeriesResult>>(
    "/api/storage-locations/series",
    input,
  );
  throwIfStorageLocationLimitReached(result);
  return unwrap(Promise.resolve(result));
}

export function bulkUpdateStorageLocations(input: StorageLocationBulkUpdateInput): Promise<StorageLocationBulkResult> {
  return unwrap(apiPost<Result<StorageLocationBulkResult>>("/api/storage-locations/bulk-update", input));
}

export function bulkDeleteStorageLocations(locationGuids: string[]): Promise<StorageLocationBulkResult> {
  return unwrap(apiPost<Result<StorageLocationBulkResult>>("/api/storage-locations/bulk-delete", { locationGuids }));
}

export async function deleteStorageLocation(guid: string): Promise<void> {
  check(await apiDelete<Result<unknown>>(`/api/storage-locations/${guid}`));
}

export async function moveCardsToStorageLocation(guid: string, scanIds: string[]): Promise<void> {
  check(await withQueuedBulkJob(apiPost<Result<unknown>>(`/api/storage-locations/${guid}/cards`, { scanIds })));
}

export function moveCardsByRules(request: MoveByRulesRequest): Promise<MoveByRulesResult> {
  return unwrap(
    withQueuedBulkJob(apiPost<Result<MoveByRulesResult>>(`/api/collections${MOVE_BY_RULES_PATH}`, request)),
  );
}

export async function markStorageLocationCardsDownloaded(guid: string, scanIds: string[]): Promise<void> {
  check(await apiPost<Result<unknown>>(`/api/storage-locations/${guid}/cards/mark-downloaded`, { scanIds }));
}

export const ensureStorageLabelLinks = (locationGuids: string[]) =>
  unwrap(apiPost<Result<StorageLabelLink[]>>("/api/storage-locations/label-links", { locationGuids }));
