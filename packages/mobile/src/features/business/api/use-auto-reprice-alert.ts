import type { AutoRepriceRun } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { autoRepriceAlertQueryOptions, markAutoRepriceAlertSeen } from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import type { AutoRepriceAlertState } from "@/lib/interfaces/business";

export function useAutoRepriceAlertsEnabled(): boolean {
  const hasBusinessTools = useHasBusinessTools();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const flags = billing.data?.featureFlags;
  return hasBusinessTools && flags?.autoRepriceAlerts === true && flags.priceChangeHistory === true;
}

export function useAutoRepriceAlert(): AutoRepriceAlertState {
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const isEnabled = useAutoRepriceAlertsEnabled();
  const options = autoRepriceAlertQueryOptions(orgId, isEnabled);
  const { data } = useQuery(options);
  const { mutate, isPending } = useMutation({
    mutationFn: (run: AutoRepriceRun) => markAutoRepriceAlertSeen({ repricedAt: run.repricedAt }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: options.queryKey });
      const previous = queryClient.getQueryData(options.queryKey) ?? null;
      queryClient.setQueryData(options.queryKey, null);
      return { previous };
    },
    onError: (_error, _run, context) => queryClient.setQueryData(options.queryKey, context?.previous ?? null),
  });
  const markSeen = useCallback((run: AutoRepriceRun) => mutate(run), [mutate]);
  return {
    alert: isEnabled ? (data ?? null) : null,
    isMarkingSeen: isPending,
    markSeen,
  };
}
