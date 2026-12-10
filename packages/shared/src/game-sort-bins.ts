import { SCAN_RULE_GAME_FIELD } from "./constants/scan-rule-fields.constant";
import type { BinRuleGroup } from "./interfaces/sort-bins.interface";

export function gameSortBinGameKey(rules: BinRuleGroup): string | null {
  const [condition] = rules.conditions;
  if (rules.conditions.length !== 1 || !condition || "conditions" in condition) return null;
  return condition.field === SCAN_RULE_GAME_FIELD &&
    condition.operator === "equals" &&
    typeof condition.value === "string"
    ? condition.value
    : null;
}

export function gameSortBinRules(
  gameKey: string | null,
  newId: () => string,
): BinRuleGroup {
  return {
    id: newId(),
    combinator: "and",
    conditions: gameKey
      ? [{ id: newId(), field: SCAN_RULE_GAME_FIELD, operator: "equals", value: gameKey }]
      : [],
  };
}

export function gameSortMatchGameKeys(binRules: BinRuleGroup[]): string[] {
  return [
    ...new Set(
      binRules
        .map(gameSortBinGameKey)
        .filter((gameKey): gameKey is string => gameKey !== null),
    ),
  ];
}
