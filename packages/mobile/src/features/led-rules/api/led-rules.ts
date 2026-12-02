import { queryOptions } from "@tanstack/react-query";
import type { LedRule, LedRuleInput, Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";

export const ledRulesQueryOptions = (orgId: string | null, gameGuid: string | undefined, isEnabled: boolean) =>
  queryOptions({
    queryKey: ["led-rules", orgId, gameGuid ?? null] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<LedRule[]>>(gameGuid ? `/api/led-rules?gameGuid=${encodeURIComponent(gameGuid)}` : "/api/led-rules"),
        [],
      ),
    enabled: !!orgId && isEnabled,
    staleTime: Infinity,
  });

export function addLedRule(input: LedRuleInput): Promise<LedRule[]> {
  return unwrap(apiPost<Result<LedRule[]>>("/api/led-rules", input));
}

export function updateLedRule(guid: string, input: LedRuleInput): Promise<LedRule[]> {
  return unwrap(apiPut<Result<LedRule[]>>(`/api/led-rules/${guid}`, input));
}

export function deleteLedRule(guid: string): Promise<LedRule[]> {
  return unwrap(apiDelete<Result<LedRule[]>>(`/api/led-rules/${guid}`));
}

export function reorderLedRules(gameGuid: string | undefined, guids: string[]): Promise<LedRule[]> {
  return unwrap(apiPut<Result<LedRule[]>>("/api/led-rules/order", { gameGuid: gameGuid ?? null, guids }));
}

export function ledRuleInputOf(rule: LedRule, isEnabled: boolean): LedRuleInput {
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
