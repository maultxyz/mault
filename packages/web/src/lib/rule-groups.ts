import {
  defaultRuleOperator,
  emptyRuleValue,
  type BinCondition,
  type BinRuleGroup,
  type FieldMeta,
} from "@magic-vault/shared";

export function ruleConditionFor(fieldMeta: FieldMeta): BinCondition {
  const operator = defaultRuleOperator(fieldMeta);
  return {
    id: crypto.randomUUID(),
    field: fieldMeta.field,
    operator,
    value: emptyRuleValue(fieldMeta, operator),
  };
}

export function createRuleCondition(): BinCondition {
  return { id: crypto.randomUUID(), field: "rarity", operator: "in", value: [] };
}

export function newRuleGroup(usesRuleLogicBuilder: boolean): BinRuleGroup {
  return usesRuleLogicBuilder ? emptyRuleGroup() : ruleGroupWithOneCondition();
}

export function ruleGroupWithOneCondition(): BinRuleGroup {
  return { id: crypto.randomUUID(), combinator: "and", conditions: [createRuleCondition()] };
}

export function emptyRuleGroup(): BinRuleGroup {
  return { id: crypto.randomUUID(), combinator: "and", conditions: [] };
}
