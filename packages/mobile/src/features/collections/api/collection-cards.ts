import {
  infiniteQueryOptions,
  keepPreviousData,
  queryOptions,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  COLLECTION_CARDS_INCLUDE_UNMATCHED_PARAM,
  COLLECTION_CARDS_RAW_CARD_DATA_MAIN_ONLY,
  COLLECTION_CARDS_RAW_CARD_DATA_NONE,
  COLLECTION_CARDS_RAW_CARD_DATA_PARAM,
  COLLECTION_CARDS_SUMMARY_REFRESHING_POLL_MS,
  EMPTY_CARD_FILTERS,
  RULE_PREVIEW_STALE_MS,
  SCAN_SAVE_CARD_LISTS_REFRESH_MS,
  cardsPageWithScannedCard,
  cardsQueryListsNewestScansFirst,
  cardsSummaryWithScannedCards,
  createKeyedRefreshThrottle,
  SHARE_LINKS_PER_SUBJECT_MAX,
  throwIfShareLinkLimitReached,
  type SetCardTagsRequest,
  type CardConditionFields,
  conditionRequestFields,
  type CardExportFile,
  type CollectionCsvExportRequest,
  type CardScanOrigin,
  type CardLanguagePrintingAvailability,
  type CollectionCardPosition,
  type CollectionCardsQuery,
  type MonitorLink,
  type ShareLinkCreateResult,
  type CollectionCardsPage,
  type CollectionCardsSummary,
  type Result,
  type ScannedCard,
  type ScanTimelineBuckets,
  type ScanTimelineGrouping,
  COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY,
  COLLECTION_CARDS_ALTERNATIVES_PARAM,
} from "@magic-vault/shared";
import { downloadCardCsv } from "@/features/cards/lib/download-card-csv";
import { apiDelete, apiGet, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";
import { BUSINESS_INTAKE_REVIEW_QUERY_KEY } from "@/lib/constants/business";
import { UNFILTERED_CARDS_QUERY } from "@/lib/constants/collections";
import { CARD_EDIT_REFRESH_DELAY_MS, SCAN_IMAGE_STALE_MS } from "@/lib/constants/query";
import type { CardUpdateBody } from "@/lib/interfaces/cards";
import type { ScanImageResponse } from "@/lib/interfaces/collections";
import type { ShareLinkCreateOptions } from "@/lib/interfaces/share-links";
import { collectionCardDetailKeys, loadThroughCardDetails } from "@/features/collections/api/card-details";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";

function cardsParams(search: string, page?: number, review = false): string {
  const params = new URLSearchParams({
    grouped: review ? "0" : "1",
    filters: JSON.stringify(review ? { ...EMPTY_CARD_FILTERS, needsAttention: true } : EMPTY_CARD_FILTERS),
    [COLLECTION_CARDS_RAW_CARD_DATA_PARAM]: COLLECTION_CARDS_RAW_CARD_DATA_NONE,
    [COLLECTION_CARDS_ALTERNATIVES_PARAM]: COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY,
  });
  if (review) params.set("unreviewed", "1");
  if (page != null) params.set("page", String(page));
  if (search) params.set("search", search);
  return params.toString();
}

export function collectionCardsQueryParams(query: CollectionCardsQuery, page: number): string {
  const params = new URLSearchParams({
    filters: JSON.stringify(query.filters),
    page: String(page),
    [COLLECTION_CARDS_RAW_CARD_DATA_PARAM]: COLLECTION_CARDS_RAW_CARD_DATA_NONE,
    [COLLECTION_CARDS_ALTERNATIVES_PARAM]: COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY,
  });
  if (query.grouped) params.set("grouped", "1");
  if (query.search) params.set("search", query.search);
  if (query.sort) params.set("sort", query.sort);
  if (query.conditionScale) params.set("conditionScale", query.conditionScale);
  return params.toString();
}

export const collectionCardsQueryOptions = (
  guid: string,
  query: CollectionCardsQuery,
  includesUnmatchedCards = false,
) =>
  infiniteQueryOptions({
    queryKey: ["collection-cards", guid, "list", query, includesUnmatchedCards] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<CollectionCardsPage>>(
          `/api/collections/${guid}/cards?${collectionCardsQueryParams(query, pageParam)}${
            includesUnmatchedCards ? `&${COLLECTION_CARDS_INCLUDE_UNMATCHED_PARAM}=1` : ""
          }`,
        ),
      ),
    initialPageParam: 0,
    getNextPageParam: (last) =>
      (last.page + 1) * last.pageSize < last.totalEntries ? last.page + 1 : undefined,
  });

export const scanTimelineBucketsQueryOptions = (
  guid: string,
  query: CollectionCardsQuery,
  grouping: ScanTimelineGrouping,
  timeZone: string,
) =>
  queryOptions({
    queryKey: ["collection-cards", guid, "scan-timeline-buckets", query, grouping, timeZone] as const,
    queryFn: () => {
      const params = new URLSearchParams(collectionCardsQueryParams(query, 0));
      params.delete("page");
      params.set("grouping", grouping);
      params.set("timeZone", timeZone);
      return unwrap(apiGet<Result<ScanTimelineBuckets>>(`/api/collections/${guid}/cards/scan-timeline?${params}`));
    },
    placeholderData: keepPreviousData,
  });

export const collectionCardsSummaryQueryOptions = (guid: string) =>
  queryOptions({
    queryKey: ["collection-cards", guid, "summary"] as const,
    queryFn: () =>
      unwrap(apiGet<Result<CollectionCardsSummary>>(`/api/collections/${guid}/cards/summary?${cardsParams("")}`)),
    refetchInterval: (query) =>
      query.state.data?.isRefreshing ? COLLECTION_CARDS_SUMMARY_REFRESHING_POLL_MS : false,
    placeholderData: keepPreviousData,
  });

export const collectionCardQueryOptions = (guid: string, scanId: string, review = false) =>
  queryOptions({
    queryKey: ["collection-card", guid, scanId, review] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<CollectionCardPosition | null>>(
          `/api/collections/${guid}/cards/${scanId}/position?${cardsParams("", undefined, review)}`,
        ),
      ),
  });

export const reviewQueueQueryOptions = (guid: string) =>
  queryOptions({
    queryKey: ["collection-cards", guid, "review-queue"] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<CollectionCardsPage>>(`/api/collections/${guid}/cards?${cardsParams("", 0, true)}`),
      ).then((page) => ({ total: page.totalEntries, firstScanId: page.items[0]?.scanId ?? null })),
  });

export function cachedCollectionCardPosition(
  queryClient: QueryClient,
  guid: string,
  scanId: string,
): CollectionCardPosition | undefined {
  const lists = queryClient.getQueriesData<InfiniteData<CollectionCardsPage>>({
    queryKey: ["collection-cards", guid, "list"],
  });
  for (const [, data] of lists) {
    const entry = data?.pages.flatMap((page) => page.items).find((item) => item.scanId === scanId);
    if (entry) {
      return { entry, index: 0, total: 0, prevScanId: null, nextScanId: null, copyIndex: 0, copyCount: entry.quantity };
    }
  }
  return undefined;
}

export function loadCardLanguagePrintingAvailability(
  guid: string,
  scanId: string,
  language: string,
): Promise<Result<CardLanguagePrintingAvailability>> {
  return apiGet<Result<CardLanguagePrintingAvailability>>(
    `/api/collections/${guid}/cards/${scanId}/language-printings/${encodeURIComponent(language)}`,
  );
}

export function updateCollectionCard(guid: string, scanId: string, body: CardUpdateBody): Promise<unknown> {
  return unwrap(apiPut<Result<unknown>>(`/api/collections/${guid}/cards/${scanId}`, body));
}

export function setCollectionCardTags(guid: string, request: SetCardTagsRequest): Promise<unknown> {
  return unwrap(withQueuedBulkJob(apiPost<Result<unknown>>(`/api/collections/${guid}/cards/tags`, request)));
}

export function setCollectionCardsFoilType(guid: string, scanIds: string[], foilType: string | null): Promise<unknown> {
  return unwrap(withQueuedBulkJob(apiPost<Result<unknown>>(`/api/collections/${guid}/cards/foil`, { scanIds, foilType })));
}

export function setCollectionCardsCondition(
  guid: string,
  scanIds: string[],
  fields: CardConditionFields,
): Promise<unknown> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<unknown>>(`/api/collections/${guid}/cards/condition`, { scanIds, ...conditionRequestFields(fields) }),
    ),
  );
}

export function markCollectionCardsDownloaded(guid: string, scanIds: string[]): Promise<unknown> {
  return unwrap(apiPost<Result<unknown>>(`/api/collections/${guid}/cards/mark-downloaded`, { scanIds }));
}

export function downloadCollectionCsv(guid: string, request: CollectionCsvExportRequest): Promise<CardExportFile> {
  return downloadCardCsv(`/api/collections/${guid}/cards/csv-export`, request);
}

export function loadCollectionCardIds(guid: string, query: CollectionCardsQuery): Promise<string[]> {
  const params = new URLSearchParams(collectionCardsQueryParams(query, 0));
  params.delete("page");
  return unwrap(apiGet<Result<string[]>>(`/api/collections/${guid}/cards/ids?${params}`));
}

export function invalidateCollectionCards(queryClient: QueryClient, guid: string): void {
  void queryClient.invalidateQueries({ queryKey: ["collection-cards", guid] });
  void queryClient.invalidateQueries({ queryKey: ["collection-card", guid] });
  void queryClient.invalidateQueries({ queryKey: ["org-overview"], refetchType: "none" });
  void queryClient.invalidateQueries({ queryKey: ["stats"], refetchType: "none" });
  void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
  void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_REVIEW_QUERY_KEY });
}

const cardEditRefreshTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function invalidateCollectionCardsAfterEdits(queryClient: QueryClient, guid: string): void {
  const pending = cardEditRefreshTimers.get(guid);
  if (pending) clearTimeout(pending);
  cardEditRefreshTimers.set(
    guid,
    setTimeout(() => {
      cardEditRefreshTimers.delete(guid);
      invalidateCollectionCards(queryClient, guid);
    }, CARD_EDIT_REFRESH_DELAY_MS),
  );
}

const throttleScanSaveRefresh = createKeyedRefreshThrottle(SCAN_SAVE_CARD_LISTS_REFRESH_MS);

export function addScannedCardToCardCaches(queryClient: QueryClient, guid: string, card: ScannedCard): void {
  let addedCardCount = 0;
  for (const query of queryClient.getQueryCache().findAll({ queryKey: ["collection-cards", guid, "list"] })) {
    if (!cardsQueryListsNewestScansFirst(query.queryKey[3] as CollectionCardsQuery)) continue;
    queryClient.setQueryData<InfiniteData<CollectionCardsPage>>(query.queryKey, (old) => {
      const firstPage = old?.pages[0];
      if (!old || !firstPage) return old;
      const patchedFirstPage = cardsPageWithScannedCard(firstPage, card);
      addedCardCount = Math.max(addedCardCount, patchedFirstPage.totalCards - firstPage.totalCards);
      return { ...old, pages: [patchedFirstPage, ...old.pages.slice(1)] };
    });
  }
  if (addedCardCount === 0) return;
  queryClient.setQueryData<CollectionCardsSummary>(collectionCardsSummaryQueryOptions(guid).queryKey, (old) =>
    old ? cardsSummaryWithScannedCards(old, UNFILTERED_CARDS_QUERY, addedCardCount) : old,
  );
}

export function invalidateAfterScanSave(queryClient: QueryClient, guid: string): void {
  throttleScanSaveRefresh(guid, () => {
    void queryClient.invalidateQueries({ queryKey: ["collection-cards", guid] });
  });
}

export function invalidateUnmatchedAfterScanSave(queryClient: QueryClient, guid: string): void {
  throttleScanSaveRefresh(`${guid}:unmatched`, () => {
    void queryClient.invalidateQueries({ queryKey: ["collection-unmatched", guid] });
  });
}

export const cardScanOriginQueryOptions = (guid: string, scanId: string) =>
  queryOptions({
    queryKey: collectionCardDetailKeys.origin(scanId),
    queryFn: (context) =>
      loadThroughCardDetails(
        context,
        guid,
        scanId,
        (details) => details.origin,
        () => unwrapOr(apiGet<Result<CardScanOrigin | null>>(`/api/collections/${guid}/cards/${scanId}/origin`), null),
      ),
    staleTime: Infinity,
  });

export const scanImageQueryOptions = (guid: string, scanId: string) =>
  queryOptions({
    queryKey: collectionCardDetailKeys.image(guid, scanId),
    queryFn: (context): Promise<ScanImageResponse> =>
      loadThroughCardDetails(
        context,
        guid,
        scanId,
        (details) => ({
          capturedImageUrl: details.images.capturedImageUrl ?? null,
          capturedBackImageUrl: details.images.capturedBackImageUrl ?? null,
        }),
        () => unwrap(apiGet<Result<ScanImageResponse>>(`/api/collections/${guid}/cards/${scanId}/image`)),
      ),
    staleTime: SCAN_IMAGE_STALE_MS,
  });

export function removeCollectionCard(guid: string, scanId: string): Promise<unknown> {
  return unwrap(apiDelete<Result<unknown>>(`/api/collections/${guid}/cards/${scanId}`));
}

export function removeCollectionCards(guid: string, scanIds: string[]): Promise<unknown> {
  return unwrap(withQueuedBulkJob(apiPost<Result<unknown>>(`/api/collections/${guid}/cards/remove-bulk`, { scanIds })));
}

export function moveCollectionCardsToCollection(
  guid: string,
  scanIds: string[],
  targetCollectionGuid: string,
): Promise<unknown> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<unknown>>(`/api/collections/${guid}/cards/move-to-collection`, { scanIds, targetCollectionGuid }),
    ),
  );
}

export function fetchCollectionCardCopies(guid: string, cardIds: string[]): Promise<ScannedCard[]> {
  const params = new URLSearchParams({ cardIds: cardIds.join(",") });
  return unwrap(apiGet<Result<ScannedCard[]>>(`/api/collections/${guid}/cards/copies?${params.toString()}`));
}

export async function createMonitorLink(
  guid: string,
  { isPublic, label, ...options }: ShareLinkCreateOptions,
): Promise<MonitorLink> {
  const result = await apiPost<ShareLinkCreateResult<MonitorLink>>(`/api/collections/${guid}/monitor-link`, {
    ...options,
    ...(isPublic ? { isPublic } : {}),
    ...(label.trim() ? { label: label.trim() } : {}),
  });
  throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.collection);
  return unwrap(Promise.resolve(result));
}

export function revokeMonitorLinks(guid: string): Promise<unknown> {
  return unwrap(apiPost<Result<unknown>>(`/api/collections/${guid}/monitor-link/revoke`));
}

export const rulePreviewCardsQueryOptions = (guid: string) =>
  queryOptions({
    queryKey: ["collection-cards", guid, "rule-preview"] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<CollectionCardsPage>>(
          `/api/collections/${guid}/cards?${new URLSearchParams({
            filters: JSON.stringify(EMPTY_CARD_FILTERS),
            page: "0",
            [COLLECTION_CARDS_RAW_CARD_DATA_PARAM]: COLLECTION_CARDS_RAW_CARD_DATA_MAIN_ONLY,
            [COLLECTION_CARDS_ALTERNATIVES_PARAM]: COLLECTION_CARDS_ALTERNATIVES_COUNT_ONLY,
          })}`,
        ),
      ),
    staleTime: RULE_PREVIEW_STALE_MS,
  });
