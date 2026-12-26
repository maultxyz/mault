import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useMobileSellingToolsEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.mobileSellingTools === true;
}
