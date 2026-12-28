import { canMarkPrivateInventory } from "@magic-vault/shared";
import { useBilling } from "@/features/billing/api/use-billing";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";

export function usePrivateInventoryEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const { billing } = useBilling();
  return canMarkPrivateInventory(hasBusinessTools, billing?.featureFlags);
}
