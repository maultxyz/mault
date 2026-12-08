import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { useQuery } from "@tanstack/react-query";

export function useOrganizationLimit() {
  const { activeOrg } = useOrg();
  const { data: billing } = useQuery(billingQueryOptions(activeOrg?.id));
  return {
    newOrganizationStartsLocked: billing?.newOrganizationStartsLocked === true,
  };
}
