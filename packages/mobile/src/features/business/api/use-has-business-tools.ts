import { useQuery } from "@tanstack/react-query";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useHasBusinessTools(): boolean {
  const orgId = useActiveOrgId();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  return access.data ? !access.data.isLocked : billing.data?.businessTools === true;
}
