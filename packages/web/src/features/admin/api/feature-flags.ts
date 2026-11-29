import { apiGet, apiPut } from "@/lib/api/client";
import { FEATURE_FLAGS_QUERY_KEY } from "@/lib/constants/admin";
import type { AdminFeatureFlagsResponse, FeatureFlagSettings, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const featureFlagsQueryOptions = queryOptions({
  queryKey: FEATURE_FLAGS_QUERY_KEY,
  queryFn: () =>
    apiGet<Result<AdminFeatureFlagsResponse>>("/api/admin/feature-flags").then((r) => r.data ?? null),
});

export function saveFeatureFlags(flags: FeatureFlagSettings): Promise<Result<AdminFeatureFlagsResponse>> {
  return apiPut("/api/admin/feature-flags", { flags });
}
