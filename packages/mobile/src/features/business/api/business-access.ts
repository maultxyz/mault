import type {
  BusinessSettings,
  BusinessSettingsResponse,
  BusinessSettingsUpdate,
  RepriceRequest,
  RepriceSummary,
  Result,
  RevertedReprice,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const businessSettingsQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["business", "settings", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<BusinessSettingsResponse>>("/api/business/settings")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });

export const businessAccessQueryOptions = (orgId: string | null) =>
  queryOptions({
    ...businessSettingsQueryOptions(orgId),
    select: (response: BusinessSettingsResponse) => response.access,
  });

export function saveBusinessSettings(settings: BusinessSettingsUpdate): Promise<BusinessSettings> {
  return unwrap(apiPut<Result<BusinessSettings>>("/api/business/settings", settings));
}

export function previewReprice(request: RepriceRequest): Promise<RepriceSummary> {
  return unwrap(apiPost<Result<RepriceSummary>>("/api/business/reprice/preview", request));
}

export function applyReprice(request: RepriceRequest): Promise<RepriceSummary> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<RepriceSummary>>("/api/business/reprice/apply", { ...request, canRunInBackground: true }),
    ),
  );
}

export function revertReprice(runId: string): Promise<RevertedReprice> {
  return unwrap(
    withQueuedBulkJob(
      apiPost<Result<RevertedReprice>>("/api/business/reprice/revert", { runId, canRunInBackground: true }),
    ),
  );
}
