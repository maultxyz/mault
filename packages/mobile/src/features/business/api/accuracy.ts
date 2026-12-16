import type {
  AccuracyCheckDetail,
  AccuracyCheckInput,
  AccuracyReport,
  AccuracySampleInput,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { BUSINESS_ACCURACY_QUERY_KEY } from "@/lib/constants/business";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const accuracyReportQueryOptions = (collectionGuid: string | null) =>
  queryOptions({
    queryKey: [...BUSINESS_ACCURACY_QUERY_KEY, "report", collectionGuid] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<AccuracyReport>>(
          `/api/business/accuracy?${new URLSearchParams({ collection: collectionGuid ?? "" }).toString()}`,
        ),
      ),
    enabled: !!collectionGuid,
    staleTime: QUERY_STALE_MS,
  });

export const accuracyCheckQueryKey = (guid: string | undefined) => [...BUSINESS_ACCURACY_QUERY_KEY, "check", guid] as const;

export const accuracyCheckQueryOptions = (guid: string | undefined) =>
  queryOptions({
    queryKey: accuracyCheckQueryKey(guid),
    queryFn: () => unwrap(apiGet<Result<AccuracyCheckDetail>>(`/api/business/accuracy/checks/${guid}`)),
    enabled: !!guid,
  });

export function createAccuracyCheck(input: AccuracyCheckInput): Promise<{ guid: string }> {
  return unwrap(apiPost<Result<{ guid: string }>>("/api/business/accuracy/checks", input));
}

export function recordAccuracySample(guid: string, input: AccuracySampleInput): Promise<null> {
  return unwrap(apiPut<Result<null>>(`/api/business/accuracy/checks/${guid}/samples`, input));
}

export function completeAccuracyCheck(guid: string): Promise<null> {
  return unwrap(apiPost<Result<null>>(`/api/business/accuracy/checks/${guid}/complete`, {}));
}
