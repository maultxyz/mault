import { apiGet } from "@/lib/api/client";
import { BILLING_STALE_MS } from "@/lib/constants/timing";
import { RESOLVED_FEATURE_FLAGS_QUERY_KEY } from "@/lib/constants/feature-flags";
import { loadServerVersion } from "@/lib/server-version";
import type {
  ResolvedFeatureFlags,
  ResolvedFeatureFlagsResponse,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

async function getFeatureFlagsWithoutBilling(): Promise<ResolvedFeatureFlags | null> {
  const serverVersion = await loadServerVersion();
  if (serverVersion?.billingEnabled !== false) return null;
  const result = await apiGet<{
    success: boolean;
    data?: ResolvedFeatureFlagsResponse;
  }>("/api/feature-flags");
  return result.data?.featureFlags ?? null;
}

export const featureFlagsWithoutBillingQueryOptions = (
  orgId: string | undefined,
) =>
  queryOptions({
    queryKey: [...RESOLVED_FEATURE_FLAGS_QUERY_KEY, orgId],
    queryFn: getFeatureFlagsWithoutBilling,
    enabled: !!orgId,
    staleTime: BILLING_STALE_MS,
    retry: false,
  });
