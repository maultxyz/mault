import { autoRepriceAlertQueryOptions, markAutoRepriceAlertSeen } from "@/features/business/api/business";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { AutoRepriceAlertState } from "@/lib/interfaces/business";
import type { AutoRepriceRun } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export function useAutoRepriceAlert(): AutoRepriceAlertState {
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const isAlertFlagOn = useFeatureFlag("autoRepriceAlerts");
  const isPriceChangeHistoryOn = useFeatureFlag("priceChangeHistory");
  const hasBusinessTools = useHasBusinessTools();
  const isEnabled = isAlertFlagOn && isPriceChangeHistoryOn && hasBusinessTools;
  const options = autoRepriceAlertQueryOptions(activeOrg?.id, isEnabled);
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
