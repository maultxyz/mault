import { queryOptions } from "@tanstack/react-query";
import type { FleetHealth, Result } from "@magic-vault/shared";
import { apiGet, unwrap } from "@/lib/api/client";
import { BUSINESS_FLEET_QUERY_KEY, QUERY_STALE_MS } from "@/lib/constants/query";

export const fleetQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: [...BUSINESS_FLEET_QUERY_KEY, orgId] as const,
    queryFn: () => unwrap(apiGet<Result<FleetHealth>>("/api/business/fleet")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });
