import { queryOptions } from "@tanstack/react-query";
import type { FleetHealth, Result } from "@magic-vault/shared";
import { apiGet, unwrap } from "@/lib/api/client";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const fleetQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["business", "fleet", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<FleetHealth>>("/api/business/fleet")),
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });
