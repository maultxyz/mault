import {
  RULE_BUILDER_COMMON_OPERATORS_BY_FIELD_TYPE,
  RULE_BUILDER_SUGGESTED_FIELD_MAX_OPTIONS,
  RULE_SHADOW_SUBSET_OPERATORS,
  RULE_VALUELESS_OPERATORS,
} from "./constants/rule-builder.constant";
import { SCAN_RULE_MARKET_VALUE_FIELDS, SCAN_RULE_PRICE_CURRENCY_BY_FIELD } from "./constants/scan-rule-fields.constant";
import { offeredRuleFields } from "./game-field-definitions";
import { isBinCopyRuleField } from "./bin-copy-rules";
import { COUNT_OPERATORS, MULTI_VALUE_OPERATORS } from "./constants/sort-bins.constant";
import { isOverflowTarget, isOverrideBin, sortOverrideBins } from "./evaluate-bin";
import type {
  BinCheckStep,
  CheckFirstMoveDirection,
  RuleBuilderFields,
  RuleBuilderOperators,
  RuleConditionSummary,
  RuleOperatorLabelKey,
  RuleOperatorOption,
  RuleValueListJoin,
  RuleWarning,
} from "./interfaces/rule-builder.interface";
import type { ScanRoutingCard } from "./interfaces/scan-routing.interface";
import {
  isRuleGroup,
  type BinCondition,
  type BinConfig,
  type BinRuleGroup,
  type ConditionOperator,
  type FieldMeta,
  type FieldType,
} from "./interfaces/sort-bins.interface";
import type { SortTestInput } from "./interfaces/sort-test.interface";
import { isPickListBin } from "./pick-list";
import { formatPriceInCurrency } from "./price-source";
import { explainSortTest } from "./sort-test";

export function ruleOperatorLabelKey(
  operator: ConditionOperator,
  fieldType: FieldType,
): RuleOperatorLabelKey {
  const usesEmptyWording = fieldType === "string" || fieldType === "enum" || fieldType === "set";
  switch (operator) {
    case "equals":
      return fieldType === "set" ? "isExactly" : fieldType === "enum" ? "equals" : "is";
    case "not_equals":
      return fieldType === "set" ? "isNotExactly" : fieldType === "enum" ? "doesNotEqual" : "isNot";
    case "contains":
      return "contains";
    case "not_contains":
      return "notContains";
    case "starts_with":
      return "startsWith";
    case "ends_with":
      return "endsWith";
    case "gt":
      return fieldType === "date" ? "after" : "moreThan";
    case "gte":
      return fieldType === "date" ? "onOrAfter" : "atLeast";
    case "lt":
      return fieldType === "date" ? "before" : "lessThan";
    case "lte":
      return fieldType === "date" ? "onOrBefore" : "atMost";
    case "in":
      return "is";
    case "not_in":
      return "isNot";
    case "contains_any":
      return "includesAny";
    case "contains_all":
      return "includesAll";
    case "contains_none":
      return "includesNone";
    case "count_equals":
      return "countIs";
    case "count_gt":
      return "countMoreThan";
    case "count_lt":
      return "countLessThan";
    case "is_null":
      return usesEmptyWording ? "isEmpty" : "isUnknown";
    case "is_not_null":
      return usesEmptyWording ? "isNotEmpty" : "isKnown";
  }
}

export function ruleBuilderOperators(
  fieldMeta: FieldMeta,
  currentOperator: ConditionOperator,
): RuleBuilderOperators {
  const commonOperators = RULE_BUILDER_COMMON_OPERATORS_BY_FIELD_TYPE[fieldMeta.type];
  const options: RuleOperatorOption[] = fieldMeta.operators.map((operator) => ({
    value: operator.value,
    labelKey: ruleOperatorLabelKey(operator.value, fieldMeta.type),
  }));
  const isCommon = (option: RuleOperatorOption) =>
    commonOperators.includes(option.value) || option.value === currentOperator;
  const common = options
    .filter(isCommon)
    .sort((a, b) => rankOf(commonOperators, a.value) - rankOf(commonOperators, b.value));
  if (common.length === 0) return { common: options, more: [] };
  return { common, more: options.filter((option) => !isCommon(option)) };
}

function rankOf(operators: ConditionOperator[], operator: ConditionOperator): number {
  const index = operators.indexOf(operator);
  return index === -1 ? operators.length : index;
}

export function defaultRuleOperator(fieldMeta: FieldMeta): ConditionOperator {
  if (isBinCopyRuleField(fieldMeta.field)) return "lt";
  const commonOperators = RULE_BUILDER_COMMON_OPERATORS_BY_FIELD_TYPE[fieldMeta.type];
  return (
    commonOperators.find((operator) => fieldMeta.operators.some((available) => available.value === operator)) ??
    fieldMeta.operators[0]?.value ??
    "equals"
  );
}

export function emptyRuleValue(fieldMeta: FieldMeta, operator: ConditionOperator): string | string[] {
  if (COUNT_OPERATORS.includes(operator)) return "";
  const takesList =
    MULTI_VALUE_OPERATORS.includes(operator) ||
    (fieldMeta.type === "set" && (operator === "equals" || operator === "not_equals"));
  return takesList ? [] : "";
}

function isSuggestedRuleField(fieldMeta: FieldMeta): boolean {
  if (SCAN_RULE_MARKET_VALUE_FIELDS.includes(fieldMeta.field)) return true;
  if (fieldMeta.type !== "enum" && fieldMeta.type !== "set") return false;
  const optionCount = fieldMeta.options?.length ?? 0;
  return optionCount > 0 && optionCount <= RULE_BUILDER_SUGGESTED_FIELD_MAX_OPTIONS;
}

export function ruleBuilderFields(fieldDefinitions: FieldMeta[], currentField?: string): RuleBuilderFields {
  const byLabel = (a: FieldMeta, b: FieldMeta) => a.label.localeCompare(b.label);
  const offered = offeredRuleFields(fieldDefinitions, currentField);
  return {
    suggested: offered.filter(isSuggestedRuleField).sort(byLabel),
    others: offered.filter((fieldMeta) => !isSuggestedRuleField(fieldMeta)).sort(byLabel),
  };
}

export function createDefaultRuleCondition(
  fieldDefinitions: FieldMeta[],
  createId: () => string,
): BinCondition | null {
  const { suggested, others } = ruleBuilderFields(fieldDefinitions);
  const fieldMeta = suggested[0] ?? others[0];
  if (!fieldMeta) return null;
  const operator = defaultRuleOperator(fieldMeta);
  return { id: createId(), field: fieldMeta.field, operator, value: emptyRuleValue(fieldMeta, operator) };
}

export function isRuleConditionIncomplete(condition: BinCondition): boolean {
  if (RULE_VALUELESS_OPERATORS.includes(condition.operator)) return false;
  return Array.isArray(condition.value) ? condition.value.length === 0 : condition.value === "";
}

export function countIncompleteRuleConditions(group: BinRuleGroup): number {
  return group.conditions.reduce(
    (count, item) =>
      count + (isRuleGroup(item) ? countIncompleteRuleConditions(item) : isRuleConditionIncomplete(item) ? 1 : 0),
    0,
  );
}

export function summarizeRuleCondition(
  condition: BinCondition,
  fieldDefinitions: FieldMeta[],
): RuleConditionSummary {
  const fieldMeta = fieldDefinitions.find((definition) => definition.field === condition.field);
  const fieldType = fieldMeta?.type ?? "string";
  const currency = SCAN_RULE_PRICE_CURRENCY_BY_FIELD[condition.field];
  const labelOf = (value: string | number) => {
    if (currency && value !== "" && Number.isFinite(Number(value))) {
      return formatPriceInCurrency(Number(value), currency);
    }
    return fieldMeta?.options?.find((option) => option.value === String(value))?.label ?? String(value);
  };
  const valueListJoin: RuleValueListJoin =
    condition.operator === "contains_all" || (fieldType === "set" && condition.operator === "equals") ? "and" : "or";
  return {
    fieldLabel: fieldMeta?.label ?? condition.field,
    operatorLabelKey: ruleOperatorLabelKey(condition.operator, fieldType),
    values: RULE_VALUELESS_OPERATORS.includes(condition.operator)
      ? []
      : Array.isArray(condition.value)
        ? condition.value.map(labelOf)
        : [labelOf(condition.value)],
    valueListJoin,
  };
}

function normalizedRuleItem(item: BinCondition | BinRuleGroup): unknown {
  if (isRuleGroup(item)) {
    return { combinator: item.conditions.length > 1 ? item.combinator : "and", conditions: item.conditions.map(normalizedRuleItem) };
  }
  const value = Array.isArray(item.value)
    ? item.value.map((entry) => entry.trim().toLowerCase()).sort()
    : typeof item.value === "string"
      ? item.value.trim().toLowerCase()
      : item.value;
  return { field: item.field, operator: item.operator, value };
}

function soleCondition(group: BinRuleGroup): BinCondition | null {
  const [only] = group.conditions;
  return group.conditions.length === 1 && only && !isRuleGroup(only) ? only : null;
}

function ruleGroupCovers(earlier: BinRuleGroup, later: BinRuleGroup): boolean {
  if (JSON.stringify(normalizedRuleItem(earlier)) === JSON.stringify(normalizedRuleItem(later))) return true;
  const earlierCondition = soleCondition(earlier);
  const laterCondition = soleCondition(later);
  if (
    !earlierCondition ||
    !laterCondition ||
    earlierCondition.field !== laterCondition.field ||
    earlierCondition.operator !== laterCondition.operator ||
    !RULE_SHADOW_SUBSET_OPERATORS.includes(earlierCondition.operator) ||
    !Array.isArray(earlierCondition.value) ||
    !Array.isArray(laterCondition.value) ||
    laterCondition.value.length === 0
  ) {
    return false;
  }
  const earlierValues = new Set(earlierCondition.value.map((value) => value.trim().toLowerCase()));
  return laterCondition.value.every((value) => earlierValues.has(value.trim().toLowerCase()));
}

function isOrdinaryRuleBin(config: BinConfig, configs: BinConfig[]): boolean {
  return (
    !config.isCatchAll &&
    !config.isDisabled &&
    !isOverrideBin(config) &&
    !isPickListBin(config) &&
    config.rules.conditions.length > 0 &&
    !isOverflowTarget(configs, config.binNumber)
  );
}

export function findRuleWarnings(configs: BinConfig[]): RuleWarning[] {
  const warnings: RuleWarning[] = [];
  if (!configs.some((config) => config.isCatchAll)) warnings.push({ kind: "noCatchAll", binNumber: null });
  const ordinaryBins = configs.filter((config) => isOrdinaryRuleBin(config, configs));
  for (const config of configs) {
    if (config.isDisabled && !config.isCatchAll) continue;
    const conditionCount = countIncompleteRuleConditions(config.rules);
    if (conditionCount > 0) warnings.push({ kind: "incomplete", binNumber: config.binNumber, conditionCount });
  }
  ordinaryBins.forEach((config, index) => {
    const shadowedBy = ordinaryBins
      .slice(0, index)
      .find((earlier) => earlier.maxCopies == null && ruleGroupCovers(earlier.rules, config.rules));
    if (shadowedBy) {
      warnings.push({ kind: "shadowed", binNumber: config.binNumber, shadowedByBinNumber: shadowedBy.binNumber });
    }
  });
  return warnings;
}

export function binCheckOrder(configs: BinConfig[]): BinCheckStep[] {
  const steps: BinCheckStep[] = [];
  const add = (config: BinConfig, kind: BinCheckStep["kind"], isTiedWithPrevious = false) =>
    steps.push({ binNumber: config.binNumber, kind, isTiedWithPrevious });
  const catchAll = configs.find((config) => config.isCatchAll);
  configs.filter((config) => !config.isDisabled && isPickListBin(config)).forEach((config) => add(config, "pickList"));
  if (catchAll?.lowMatchPercent != null) add(catchAll, "lowMatch");
  const checkedFirst = checkedFirstBins(configs);
  checkedFirst.forEach((config, index) => {
    const previous = checkedFirst[index - 1];
    add(config, "first", !!previous && config.overridePriority != null && previous.overridePriority === config.overridePriority);
  });
  configs.filter((config) => isOrdinaryRuleBin(config, configs)).forEach((config) => add(config, "rules"));
  if (catchAll) add(catchAll, "everythingElse");
  return steps;
}

export function checkedFirstBins(configs: BinConfig[]): BinConfig[] {
  return sortOverrideBins(configs).filter(
    (config) =>
      (config.isCatchAll || !config.isDisabled) &&
      !isPickListBin(config) &&
      config.rules.conditions.length > 0 &&
      !isOverflowTarget(configs, config.binNumber),
  );
}

export function moveCheckedFirstBin(
  configs: BinConfig[],
  binNumber: number,
  direction: CheckFirstMoveDirection,
): Map<number, number> | null {
  const order = checkedFirstBins(configs).map((config) => config.binNumber);
  const index = order.indexOf(binNumber);
  const targetIndex = direction === "earlier" ? index - 1 : index + 1;
  if (index === -1 || targetIndex < 0 || targetIndex >= order.length) return null;
  [order[index], order[targetIndex]] = [order[targetIndex], order[index]];
  return new Map(order.map((orderedBinNumber, position) => [orderedBinNumber, position + 1]));
}

export function binsWithCheckedFirstMove(
  configs: BinConfig[],
  binNumber: number,
  direction: CheckFirstMoveDirection,
): BinConfig[] {
  const priorities = moveCheckedFirstBin(configs, binNumber, direction);
  if (!priorities) return configs;
  return configs.map((config) =>
    priorities.has(config.binNumber)
      ? { ...config, overridePriority: priorities.get(config.binNumber) ?? null }
      : config,
  );
}

export function binsWithChangedPriority(saved: BinConfig[], draft: BinConfig[]): BinConfig[] {
  return draft.filter((bin) => {
    const savedBin = saved.find((candidate) => candidate.binNumber === bin.binNumber);
    return !!savedBin && (savedBin.overridePriority ?? null) !== (bin.overridePriority ?? null);
  });
}

export function previewBinDestinations(
  cards: ScanRoutingCard[],
  input: Omit<SortTestInput, "card">,
): (number | null)[] {
  return cards.map((card) => explainSortTest({ ...input, card }).binNumber);
}

export function binsOutsideCheckOrder(configs: BinConfig[]): BinConfig[] {
  const checkedBinNumbers = new Set(binCheckOrder(configs).map((step) => step.binNumber));
  return configs.filter((config) => !checkedBinNumbers.has(config.binNumber));
}

export function firstBinFreeForNewRule(configs: BinConfig[]): BinConfig | null {
  return (
    configs.find(
      (config) =>
        !config.isCatchAll &&
        !config.isDisabled &&
        !isPickListBin(config) &&
        config.rules.conditions.length === 0 &&
        !isOverflowTarget(configs, config.binNumber),
    ) ?? null
  );
}

export function ruleGroupDepth(group: BinRuleGroup): number {
  return group.conditions.reduce(
    (depth, item) => (isRuleGroup(item) ? Math.max(depth, ruleGroupDepth(item) + 1) : depth),
    0,
  );
}

export function addConditionToRuleGroup(
  group: BinRuleGroup,
  condition: BinCondition,
  combinator: BinRuleGroup["combinator"],
  maxDepth: number,
  createId: () => string,
): BinRuleGroup | null {
  if (group.conditions.length <= 1 || group.combinator === combinator) {
    return { ...group, combinator, conditions: [...group.conditions, condition] };
  }
  if (ruleGroupDepth(group) >= maxDepth) return null;
  return { id: createId(), combinator, conditions: [group, condition] };
}

export function withoutEmptyRuleGroups(group: BinRuleGroup): BinRuleGroup {
  const conditions = group.conditions
    .map((item) => (isRuleGroup(item) ? withoutEmptyRuleGroups(item) : item))
    .filter((item) => !isRuleGroup(item) || item.conditions.length > 0);
  const [only] = conditions;
  if (conditions.length === 1 && only && isRuleGroup(only)) return only;
  return { ...group, conditions };
}

export function moveCheckStep(
  configs: BinConfig[],
  binNumber: number,
  direction: CheckFirstMoveDirection,
): Map<number, number> | null {
  const order = binCheckOrder(configs)
    .filter((step) => step.kind === "first" || step.kind === "rules")
    .map((step) => step.binNumber);
  const index = order.indexOf(binNumber);
  const targetIndex = direction === "earlier" ? index - 1 : index + 1;
  if (index === -1 || targetIndex < 0 || targetIndex >= order.length) return null;
  [order[index], order[targetIndex]] = [order[targetIndex], order[index]];
  return new Map(order.map((orderedBinNumber, position) => [orderedBinNumber, position + 1]));
}
