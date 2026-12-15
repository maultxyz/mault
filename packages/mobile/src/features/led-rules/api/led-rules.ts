import { queryOptions } from "@tanstack/react-query";
import type { LedRule, LedRuleInput, Result } from "@magic-vault/shared";
import { apiDelete, apiGet, apiPost, apiPut, unwrap, unwrapOr } from "@/lib/api/client";

function ledRulesQueryString(gameGuid: string | undefined, withSounds: boolean): string {
  const params = new URLSearchParams();
  if (gameGuid) params.set("gameGuid", gameGuid);
  if (withSounds) params.set("sounds", "1");
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const ledRulesQueryOptions = (
  orgId: string | null,
  gameGuid: string | undefined,
  isEnabled: boolean,
  withSounds = false,
) =>
  queryOptions({
    queryKey: ["led-rules", orgId, gameGuid ?? null, withSounds ? "sounds" : "lights"] as const,
    queryFn: () => unwrapOr(apiGet<Result<LedRule[]>>(`/api/led-rules${ledRulesQueryString(gameGuid, withSounds)}`), []),
    enabled: !!orgId && isEnabled,
    staleTime: Infinity,
  });

export function addLedRule(input: LedRuleInput, gameGuid: string | undefined, withSounds: boolean): Promise<LedRule[]> {
  return unwrap(apiPost<Result<LedRule[]>>(`/api/led-rules${ledRulesQueryString(gameGuid, withSounds)}`, input));
}

export function updateLedRule(
  guid: string,
  input: LedRuleInput,
  gameGuid: string | undefined,
  withSounds: boolean,
): Promise<LedRule[]> {
  return unwrap(apiPut<Result<LedRule[]>>(`/api/led-rules/${guid}${ledRulesQueryString(gameGuid, withSounds)}`, input));
}

export function deleteLedRule(guid: string, gameGuid: string | undefined, withSounds: boolean): Promise<LedRule[]> {
  return unwrap(apiDelete<Result<LedRule[]>>(`/api/led-rules/${guid}${ledRulesQueryString(gameGuid, withSounds)}`));
}

export function reorderLedRules(gameGuid: string | undefined, guids: string[], withSounds: boolean): Promise<LedRule[]> {
  return unwrap(
    apiPut<Result<LedRule[]>>(`/api/led-rules/order${ledRulesQueryString(undefined, withSounds)}`, {
      gameGuid: gameGuid ?? null,
      guids,
    }),
  );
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
