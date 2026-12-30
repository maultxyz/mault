import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import type { SorterStatusFlags } from "@/lib/interfaces/sorter";

export function useSorterStatusFlags(): SorterStatusFlags {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return {
    isHealthEnabled: billing.data?.featureFlags?.sorterHealthDetails === true,
    isWifiUpdateEnabled: billing.data?.featureFlags?.sorterWifiUpdates === true,
  };
}
