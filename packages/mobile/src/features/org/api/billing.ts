import { queryOptions } from "@tanstack/react-query";
import { apiGet, unwrapOr } from "@/lib/api/client";
import { BILLING_STALE_MS } from "@/lib/constants/query";
import type { BillingStatus } from "@magic-vault/shared";

async function loadBillingStatus(): Promise<BillingStatus | null> {
  return unwrapOr(apiGet<{ success: boolean; data?: BillingStatus }>("/api/billing"), null);
}

export const billingQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["billing", orgId] as const,
    queryFn: loadBillingStatus,
    enabled: !!orgId,
    staleTime: BILLING_STALE_MS,
    retry: false,
  });
