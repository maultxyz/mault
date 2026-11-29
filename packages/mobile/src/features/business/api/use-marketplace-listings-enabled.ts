import { useQuery } from "@tanstack/react-query";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useMarketplaceListingsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return hasBusinessTools && billing.data?.featureFlags?.marketplaceListings === true;
}
