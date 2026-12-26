import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useLookingForPageEnabled(): boolean {
  const { data } = useQuery(billingQueryOptions(useActiveOrgId()));
  return data?.featureFlags?.lookingForList === true && data.featureFlags.lookingForPage === true;
}
