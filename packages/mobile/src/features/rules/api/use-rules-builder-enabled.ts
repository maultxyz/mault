import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useRulesBuilderEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.sortingRulesBuilder === true;
}
