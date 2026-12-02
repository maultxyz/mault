import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api/client";
import type { LedRule, LedRuleInput, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const ledRulesQueryOptions = (
  orgId: string | undefined,
  gameGuid: string | undefined,
) =>
  queryOptions({
    queryKey: ["led-rules", orgId, gameGuid ?? null] as const,
    queryFn: () =>
      apiGet<Result<LedRule[]>>(
        gameGuid
          ? `/api/led-rules?gameGuid=${encodeURIComponent(gameGuid)}`
          : "/api/led-rules",
      ).then((r) => r.data ?? []),
    enabled: !!orgId,
    staleTime: Infinity,
  });

export function addLedRule(input: LedRuleInput): Promise<Result<LedRule[]>> {
  return apiPost<Result<LedRule[]>>("/api/led-rules", input);
}

export function updateLedRule(
  guid: string,
  input: LedRuleInput,
): Promise<Result<LedRule[]>> {
  return apiPut<Result<LedRule[]>>(`/api/led-rules/${guid}`, input);
}

export function deleteLedRule(guid: string): Promise<Result<LedRule[]>> {
  return apiDelete<Result<LedRule[]>>(`/api/led-rules/${guid}`);
}

export function reorderLedRules(
  gameGuid: string | undefined,
  guids: string[],
): Promise<Result<LedRule[]>> {
  return apiPut<Result<LedRule[]>>("/api/led-rules/order", {
    gameGuid: gameGuid ?? null,
    guids,
  });
}

export function toLedRuleInput(rule: LedRule, isEnabled = rule.isEnabled): LedRuleInput {
  return {
    name: rule.name,
    isEnabled,
    trigger: rule.trigger,
    gameGuid: rule.gameGuid,
    event: rule.event,
    rules: rule.rules,
    steps: rule.steps,
  };
}
