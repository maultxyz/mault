import type { ScanImageUrls } from "@/lib/interfaces/cards";
import type { CreateCollectionRequest } from "@/lib/interfaces/collections";
import {
  collectionCardDetailKeys,
  loadThroughCardDetails,
} from "@/features/collections/api/card-details";
import {
  apiDelete,
  apiGet,
  apiPost,
  apiPut,
  fetchWithAuthRetry,
  handleForbidden,
} from "@/lib/api/client";
import {
  type AddManualCardRequest,
  type BulkJobQueued,
  type AddManualCardResult,
  conditionRequestFields,
  type CardCondition,
  type CardmarketCondition,
  type CardLanguagePrintingAvailability,
  type CardScanOrigin,
  type CollectionCsvImportRequest,
  type CollectionCsvImportResult,
  type Collection,
  type EditCollectionFormValues,
  type IdentifyUnmatchedCardRequest,
  type RetryUnmatchedCardsBatchResult,
  type RetryUnmatchedCardsRequest,
  type MatchedScanDiagnostics,
  type MoveCardsToCollectionResult,
  type Result,
  type SetCardTagsRequest,
  type ReviewAcceptRequest,
  type ReviewAutoCheckClientInput,
  type ReviewAutoCheckResult,
  type ReviewAcceptResult,
  type ReviewGridAttributeUpdate,
  SCAN_SAVE_ACCEPTED_STATUSES,
  SCAN_SAVE_REQUEST_TIMEOUT_MS,
  buildScanSaveRequest,
  throwIfOrgAccessLocked,
  type ScannedCard,
  type SortOnlyScanRequest,
  type UnmatchedCard,
  type UnmatchedCardsPage,
} from "@magic-vault/shared";
import { ApiStatusError } from "@/lib/api/api-status-error";
import { announceQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import type {
  CardSaveResult,
  ScanSaveOptions,
  UnmatchedSaveResult,
} from "@/lib/interfaces/scanner";
import { queryOptions } from "@tanstack/react-query";

export async function loadCollections(): Promise<Result<Collection[]>> {
  return apiGet<Result<Collection[]>>("/api/collections");
}

export const collectionsQueryOptions = queryOptions({
  queryKey: ["collections"] as const,
  queryFn: () => loadCollections().then((r) => r.data ?? []),
  staleTime: Infinity,
});

export async function createCollection(
  values: CreateCollectionRequest,
): Promise<Result<Collection[]>> {
  return apiPost<Result<Collection[]>>("/api/collections", values);
}

export async function updateCollection(
  guid: string,
  values: EditCollectionFormValues,
): Promise<Result<Collection[]>> {
  return apiPut<Result<Collection[]>>(`/api/collections/${guid}`, values);
}

export async function checkCollectionName(
  name: string,
  excludeGuid?: string,
): Promise<Result<{ available: boolean }>> {
  const params = new URLSearchParams({ name });
  if (excludeGuid) params.set("excludeGuid", excludeGuid);
  return apiGet<Result<{ available: boolean }>>(
    `/api/collections/check-name?${params.toString()}`,
  );
}

export async function activateCollection(
  guid: string,
): Promise<Result<Collection[]>> {
  return apiPut<Result<Collection[]>>(`/api/collections/${guid}/active`);
}

export async function deleteCollection(
  guid: string,
): Promise<Result<Collection[]>> {
  return apiDelete<Result<Collection[]>>(`/api/collections/${guid}`);
}

export async function loadCardImage(
  guid: string,
  scanId: string,
): Promise<Result<ScanImageUrls>> {
  return apiGet<Result<ScanImageUrls>>(
    `/api/collections/${guid}/cards/${scanId}/image`,
  );
}

export async function loadCardDiagnostics(
  guid: string,
  scanId: string,
): Promise<Result<MatchedScanDiagnostics | null>> {
  return apiGet<Result<MatchedScanDiagnostics | null>>(
    `/api/collections/${guid}/cards/${scanId}/diagnostics`,
  );
}

export const cardDiagnosticsQueryOptions = (
  collectionGuid: string | undefined,
  scanId: string | undefined,
) =>
  queryOptions({
    queryKey: collectionCardDetailKeys.diagnostics(collectionGuid, scanId),
    queryFn: (context) =>
      loadThroughCardDetails(
        context,
        collectionGuid,
        scanId,
        (details) => details.diagnostics,
        () =>
          loadCardDiagnostics(collectionGuid!, scanId!).then(
            (r) => r.data ?? null,
          ),
      ),
    enabled: !!collectionGuid && !!scanId,
    staleTime: Infinity,
  });

export const cardScanOriginQueryOptions = (
  collectionGuid: string | undefined,
  scanId: string,
) =>
  queryOptions({
    queryKey: collectionCardDetailKeys.origin(scanId),
    queryFn: (context) =>
      loadThroughCardDetails(
        context,
        collectionGuid,
        scanId,
        (details) => details.origin,
        () =>
          apiGet<Result<CardScanOrigin | null>>(
            `/api/collections/${collectionGuid}/cards/${scanId}/origin`,
          ).then((r) => r.data ?? null),
      ),
    enabled: !!collectionGuid,
    staleTime: Infinity,
  });

function scanSaveHeaders(orgId: string | null | undefined): Record<string, string> {
  return {
    "Content-Type": "application/json",
    ...(orgId ? { "X-Org-Id": orgId } : {}),
  };
}

export async function addCollectionCard(
  guid: string,
  record: ScannedCard,
  { deviceGuid, orgId, isRetry, storageLocationGuid, scannedWithSorter }: ScanSaveOptions,
): Promise<CardSaveResult> {
  const { res } = await fetchWithAuthRetry(`/api/collections/${guid}/cards`, {
    method: "POST",
    headers: scanSaveHeaders(orgId),
    body: JSON.stringify(buildScanSaveRequest(record, { deviceGuid, isRetry, storageLocationGuid, scannedWithSorter })),
    signal: AbortSignal.timeout(SCAN_SAVE_REQUEST_TIMEOUT_MS),
  });
  await handleForbidden(res);
  await throwIfOrgAccessLocked(res);
  if (res.ok || SCAN_SAVE_ACCEPTED_STATUSES.includes(res.status))
    return res.json();
  throw new ApiStatusError(res.status);
}

export async function recordSortOnlyScan(
  guid: string,
  request: SortOnlyScanRequest,
  orgId: string | null,
): Promise<CardSaveResult> {
  const { res } = await fetchWithAuthRetry(`/api/collections/${guid}/cards/sorted`, {
    method: "POST",
    headers: scanSaveHeaders(orgId),
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(SCAN_SAVE_REQUEST_TIMEOUT_MS),
  });
  await handleForbidden(res);
  await throwIfOrgAccessLocked(res);
  if (res.ok || res.status === 402) return res.json();
  throw new ApiStatusError(res.status);
}

export async function updateCollectionCard(
  guid: string,
  scanId: string,
  card: ScannedCard["card"],
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      card,
    },
  );
}

export async function updateCollectionCardAttributes(
  guid: string,
  scanId: string,
  update: ReviewGridAttributeUpdate,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    update,
  );
}

export async function setCollectionCardBin(
  guid: string,
  scanId: string,
  binNumber: number,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      binNumber,
    },
  );
}

export async function confirmCollectionCard(
  guid: string,
  scanId: string,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      confirmed: true,
    },
  );
}

export async function markCollectionCardReviewed(
  guid: string,
  scanId: string,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      reviewed: true,
    },
  );
}

export async function setCollectionCardFoilType(
  guid: string,
  scanId: string,
  isFoil: boolean,
  foilType: string | null,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      isFoil,
      foilType,
    },
  );
}

export async function setCollectionCardCondition(
  guid: string,
  scanId: string,
  condition: CardCondition,
  cardmarketCondition: CardmarketCondition | null = null,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    conditionRequestFields({ condition, cardmarketCondition }),
  );
}

export async function setCollectionCardLanguage(
  guid: string,
  scanId: string,
  language: string,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(
    `/api/collections/${guid}/cards/${scanId}`,
    {
      language,
    },
  );
}

export async function loadCardLanguagePrintingAvailability(
  guid: string,
  scanId: string,
  language: string,
): Promise<Result<CardLanguagePrintingAvailability>> {
  return apiGet<Result<CardLanguagePrintingAvailability>>(
    `/api/collections/${guid}/cards/${scanId}/language-printings/${encodeURIComponent(language)}`,
  );
}

export async function setCollectionCardStamp(
  guid: string,
  scanId: string,
  stamp: string | null,
): Promise<Result<ScannedCard>> {
  return apiPut<Result<ScannedCard>>(`/api/collections/${guid}/cards/${scanId}`, {
    stamp,
  });
}

export async function fetchCollectionCardCopies(
  guid: string,
  cardIds: string[],
): Promise<ScannedCard[]> {
  const params = new URLSearchParams({ cardIds: cardIds.join(",") });
  const result = await apiGet<Result<ScannedCard[]>>(
    `/api/collections/${guid}/cards/copies?${params}`,
  );
  if (!result.success || result.data === undefined) {
    throw new Error(result.message ?? "Failed to load card copies.");
  }
  return result.data;
}

export async function removeCollectionCard(
  guid: string,
  scanId: string,
): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/cards/${scanId}`);
}

export async function autoCheckCollectionReviewCards(
  guid: string,
  scanIds: string[],
  clientInputs: ReviewAutoCheckClientInput[] = [],
): Promise<ReviewAutoCheckResult> {
  const result = await apiPost<Result<ReviewAutoCheckResult>>(
    `/api/collections/${guid}/cards/auto-check`,
    clientInputs.length > 0 ? { scanIds, clientInputs } : { scanIds },
  );
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export async function acceptCollectionCardReviews(
  guid: string,
  request: ReviewAcceptRequest,
): Promise<Result<ReviewAcceptResult & BulkJobQueued>> {
  return announceQueuedBulkJob(
    await apiPost<Result<ReviewAcceptResult & BulkJobQueued>>(
      `/api/collections/${guid}/cards/accept-review`,
      request,
    ),
  );
}

export async function setCollectionCardTags(
  guid: string,
  request: SetCardTagsRequest,
): Promise<Result<{ changedScanIds: string[] } & BulkJobQueued>> {
  return announceQueuedBulkJob(
    await apiPost<Result<{ changedScanIds: string[] } & BulkJobQueued>>(
      `/api/collections/${guid}/cards/tags`,
      request,
    ),
  );
}

export async function removeCollectionCards(
  guid: string,
  scanIds: string[],
): Promise<Result<BulkJobQueued | null>> {
  return announceQueuedBulkJob(
    await apiPost<Result<BulkJobQueued | null>>(`/api/collections/${guid}/cards/remove-bulk`, {
      scanIds,
    }),
  );
}

export async function moveCollectionCardsToCollection(
  guid: string,
  scanIds: string[],
  targetCollectionGuid: string,
): Promise<Result<MoveCardsToCollectionResult & BulkJobQueued>> {
  return announceQueuedBulkJob(
    await apiPost<Result<MoveCardsToCollectionResult & BulkJobQueued>>(
      `/api/collections/${guid}/cards/move-to-collection`,
      { scanIds, targetCollectionGuid },
    ),
  );
}

export async function markCollectionCardsDownloaded(
  guid: string,
  scanIds: string[],
): Promise<Result<null>> {
  return apiPost<Result<null>>(
    `/api/collections/${guid}/cards/mark-downloaded`,
    { scanIds },
  );
}

export async function setCollectionCardsCondition(
  guid: string,
  scanIds: string[],
  condition: CardCondition,
  cardmarketCondition: CardmarketCondition | null = null,
): Promise<Result<BulkJobQueued | null>> {
  return announceQueuedBulkJob(
    await apiPost<Result<BulkJobQueued | null>>(`/api/collections/${guid}/cards/condition`, {
      scanIds,
      ...conditionRequestFields({ condition, cardmarketCondition }),
    }),
  );
}

export async function setCollectionCardsFoilType(
  guid: string,
  scanIds: string[],
  foilType: string | null,
): Promise<Result<BulkJobQueued | null>> {
  return announceQueuedBulkJob(
    await apiPost<Result<BulkJobQueued | null>>(`/api/collections/${guid}/cards/foil`, {
      scanIds,
      foilType,
    }),
  );
}

export async function clearCollectionCards(
  guid: string,
): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/cards`);
}

export async function releaseScanLock(guid: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/scan-lock`);
}

export async function loadUnmatchedCards(
  guid: string,
  limit: number,
  offset = 0,
  signal?: AbortSignal,
): Promise<Result<UnmatchedCardsPage>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return apiGet<Result<UnmatchedCardsPage>>(
    `/api/collections/${guid}/unmatched?${params}`,
    { signal },
  );
}

export async function addUnmatchedCard(
  guid: string,
  record: UnmatchedCard,
  { deviceGuid, orgId, isRetry }: ScanSaveOptions,
): Promise<UnmatchedSaveResult> {
  const { res } = await fetchWithAuthRetry(`/api/collections/${guid}/unmatched`, {
    method: "POST",
    headers: scanSaveHeaders(orgId),
    body: JSON.stringify(buildScanSaveRequest(record, { deviceGuid, isRetry })),
    signal: AbortSignal.timeout(SCAN_SAVE_REQUEST_TIMEOUT_MS),
  });
  await handleForbidden(res);
  await throwIfOrgAccessLocked(res);
  if (res.ok || res.status === 409) return res.json();
  throw new ApiStatusError(res.status);
}

export async function removeUnmatchedCard(
  guid: string,
  scanId: string,
): Promise<Result<null>> {
  return apiDelete<Result<null>>(
    `/api/collections/${guid}/unmatched/${scanId}`,
  );
}

export function removeUnmatchedScan(
  guid: string,
  scanId: string,
): Promise<boolean> {
  return removeUnmatchedCard(guid, scanId)
    .then((result) => result.success)
    .catch(() => false);
}

export async function clearUnmatchedCards(guid: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/unmatched`);
}

export function clearUnmatchedScans(guid: string): Promise<boolean> {
  return clearUnmatchedCards(guid)
    .then((result) => result.success)
    .catch(() => false);
}

export async function identifyUnmatchedCard(
  guid: string,
  scanId: string,
  request: IdentifyUnmatchedCardRequest,
): Promise<Result<ScannedCard>> {
  return apiPost<Result<ScannedCard>>(
    `/api/collections/${guid}/unmatched/${scanId}/identify`,
    request,
  );
}

export async function retryUnmatchedCardsBatch(
  guid: string,
  scanIds: string[],
): Promise<RetryUnmatchedCardsBatchResult> {
  const result = await apiPost<Result<RetryUnmatchedCardsBatchResult>>(
    `/api/collections/${guid}/unmatched/retry`,
    { scanIds } satisfies RetryUnmatchedCardsRequest,
  );
  if (!result.success || !result.data) {
    throw new Error(result.message);
  }
  return result.data;
}

export async function addManualCollectionCard(
  guid: string,
  request: AddManualCardRequest,
): Promise<AddManualCardResult> {
  return apiPost<AddManualCardResult>(
    `/api/collections/${guid}/cards/manual`,
    request,
  );
}

export function previewCollectionCsvImport(
  guid: string,
  request: CollectionCsvImportRequest,
): Promise<Result<CollectionCsvImportResult>> {
  return apiPost<Result<CollectionCsvImportResult>>(
    `/api/collections/${guid}/cards/csv-import/preview`,
    request,
  );
}

export async function importCollectionCsv(
  guid: string,
  request: CollectionCsvImportRequest,
): Promise<Result<CollectionCsvImportResult>> {
  return announceQueuedBulkJob(
    await apiPost<Result<CollectionCsvImportResult>>(
      `/api/collections/${guid}/cards/csv-import`,
      { ...request, canRunInBackground: true },
    ),
  );
}
