import { billingQueryOptions } from "@/features/billing/api/billing";
import type { LedRule } from "@magic-vault/shared";
import type { QueryClient, QueryKey } from "@tanstack/react-query";

export function storeLedRulesResult(
  queryClient: QueryClient,
  orgId: string | undefined,
  queryKey: QueryKey,
  rules: LedRule[],
) {
  void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId], refetchType: "none" });
  void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
  void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
  queryClient.setQueryData(queryKey, rules);
}
