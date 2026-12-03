import type { LedRule, LedRuleEvent, LedRulesDraftFormValues } from "@magic-vault/shared";
import { LED_RULE_PAUSE_REASONS_WITHOUT_EVENT, LED_RULE_PAUSE_REASON_EVENTS } from "@/lib/constants/led-rules";
import type { ScannerPauseReason } from "@/lib/interfaces/scanner";

export function toLedRulesDraft(rules: LedRule[]): LedRulesDraftFormValues {
  return {
    order: rules.map((rule) => rule.guid),
    enabled: Object.fromEntries(rules.map((rule) => [rule.guid, rule.isEnabled])),
  };
}

export function orderLedRules(rules: LedRule[], order: string[]): LedRule[] {
  const byGuid = new Map(rules.map((rule) => [rule.guid, rule]));
  const ordered = order.flatMap((guid) => byGuid.get(guid) ?? []);
  const placed = new Set(ordered.map((rule) => rule.guid));
  return [...ordered, ...rules.filter((rule) => !placed.has(rule.guid))];
}

export function moveLedRuleWithinTrigger(orderedRules: LedRule[], guid: string, offset: number): string[] {
  const order = orderedRules.map((rule) => rule.guid);
  const moving = orderedRules.find((rule) => rule.guid === guid);
  if (!moving) return order;
  const sameTrigger = orderedRules.filter((rule) => rule.trigger === moving.trigger).map((rule) => rule.guid);
  const neighbor = sameTrigger[sameTrigger.indexOf(guid) + offset];
  if (!neighbor) return order;
  const from = order.indexOf(guid);
  const to = order.indexOf(neighbor);
  order[from] = neighbor;
  order[to] = guid;
  return order;
}

export function ledRuleEventForPause(reason: ScannerPauseReason): LedRuleEvent | null {
  if (LED_RULE_PAUSE_REASONS_WITHOUT_EVENT.includes(reason)) return null;
  return LED_RULE_PAUSE_REASON_EVENTS[reason] ?? "attention";
}
