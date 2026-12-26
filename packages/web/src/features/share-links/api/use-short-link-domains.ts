import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import type { BillingShortLinkDomains } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";

export function useShortLinkDomains(): BillingShortLinkDomains | null {
  const { activeOrg } = useOrg();
  const { data: billing } = useQuery(billingQueryOptions(activeOrg?.id));
  return billing?.shortLinkDomains ?? null;
}
