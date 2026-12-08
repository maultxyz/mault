import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { OrderSortConfig } from "@magic-vault/shared";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { setOrderSortConfig } from "@/features/rules/api/bin-sets";
import { useActiveOrgId } from "@/hooks/use-org";
import type { OrderSortConfigUpdate } from "@/lib/interfaces/rules";

export function useOrderSortConfigUpdate(setGuid: string): OrderSortConfigUpdate {
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const mutation = useMutation({
    mutationFn: (config: OrderSortConfig) => setOrderSortConfig(setGuid, config),
    onSuccess: (next) => queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, next),
  });
  return {
    isPending: mutation.isPending,
    error: mutation.error,
    update: async (config) => {
      try {
        await mutation.mutateAsync(config);
        return true;
      } catch {
        return false;
      }
    },
  };
}
