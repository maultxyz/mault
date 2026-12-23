import { canMarkPrivateInventory } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function usePrivateInventoryEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return canMarkPrivateInventory(billing.data?.businessTools === true, billing.data?.featureFlags);
}
