import { queryOptions } from "@tanstack/react-query";
import type { ResolvedFeatureFlagsResponse } from "@magic-vault/shared";
import { apiGet } from "@/lib/api/client";
import { BILLING_STALE_MS } from "@/lib/constants/query";

export const tofFeatureFlagQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["tof-sensor-calibration-flag", orgId] as const,
    queryFn: async () => {
      const result = await apiGet<{ success: boolean; data?: ResolvedFeatureFlagsResponse }>("/api/feature-flags");
      if (!result.success || !result.data) throw new Error("Could not load feature flags");
      return result.data.featureFlags.tofSensorCalibration === true;
    },
    enabled: !!orgId,
    staleTime: BILLING_STALE_MS,
    retry: false,
  });
