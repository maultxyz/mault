import { useQuery } from "@tanstack/react-query";
import type { BillingShortLinkDomains } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useShortLinkDomains(): BillingShortLinkDomains | null {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.shortLinkDomains ?? null;
}
