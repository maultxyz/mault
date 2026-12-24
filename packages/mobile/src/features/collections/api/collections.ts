import { queryOptions } from "@tanstack/react-query";
import type { NewCollectionFormValues } from "@magic-vault/shared";
import type {
  Collection,
  CollectionCsvImportRequest,
  CollectionCsvImportResult,
  DeckLinkImportResult,
  EditCollectionFormValues,
  Result,
} from "@magic-vault/shared";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { apiDelete, apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { QUERY_STALE_MS } from "@/lib/constants/query";
import { ApiResultError } from "@/lib/api/api-result-error";
import { API_RESULT_DEFAULT_MESSAGE } from "@/lib/constants/errors";

export const collectionsQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["collections", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<Collection[]>>("/api/collections")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
    refetchOnWindowFocus: true,
  });

export function createCollection(values: NewCollectionFormValues): Promise<Collection[]> {
  return unwrap(apiPost<Result<Collection[]>>("/api/collections", values));
}

export function updateCollection(guid: string, values: EditCollectionFormValues): Promise<Collection[]> {
  return unwrap(apiPut<Result<Collection[]>>(`/api/collections/${guid}`, values));
}

export function deleteCollection(guid: string): Promise<Collection[]> {
  return unwrap(apiDelete<Result<Collection[]>>(`/api/collections/${guid}`));
}

export function emptyCollection(guid: string): Promise<unknown> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/cards`).then((result) => {
    if (!result.success) throw new ApiResultError(result.message ?? API_RESULT_DEFAULT_MESSAGE);
    return null;
  });
}

export function releaseScanLock(guid: string): Promise<unknown> {
  return apiDelete<Result<null>>(`/api/collections/${guid}/scan-lock`);
}

export function checkCollectionName(name: string, excludeGuid?: string): Promise<boolean> {
  const params = new URLSearchParams({ name });
  if (excludeGuid) params.set("excludeGuid", excludeGuid);
  return apiGet<Result<{ available: boolean }>>(`/api/collections/check-name?${params.toString()}`).then(
    (result) => result.data?.available ?? true,
  );
}

export function loadDeckLink(url: string): Promise<DeckLinkImportResult> {
  return apiPost<DeckLinkImportResult>("/api/cards/deck-link", { url });
}

export const previewCollectionCsvImport = (guid: string, request: CollectionCsvImportRequest) =>
  unwrap(apiPost<Result<CollectionCsvImportResult>>(`/api/collections/${guid}/cards/csv-import/preview`, request));

export const importCollectionCsv = (guid: string, request: CollectionCsvImportRequest) =>
  unwrap(
    withQueuedBulkJob(
      apiPost<Result<CollectionCsvImportResult>>(`/api/collections/${guid}/cards/csv-import`, {
        ...request,
        canRunInBackground: true,
      }),
    ),
  );
