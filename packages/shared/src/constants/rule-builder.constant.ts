import type {
  ConditionOperator,
  FieldType,
} from "../interfaces/sort-bins.interface";

export const RULE_OPERATOR_LABEL_KEYS = [
  "is",
  "isNot",
  "equals",
  "doesNotEqual",
  "isExactly",
  "isNotExactly",
  "contains",
  "notContains",
  "startsWith",
  "endsWith",
  "moreThan",
  "atLeast",
  "lessThan",
  "atMost",
  "after",
  "onOrAfter",
  "before",
  "onOrBefore",
  "includesAny",
  "includesAll",
  "includesNone",
  "countIs",
  "countMoreThan",
  "countLessThan",
  "isEmpty",
  "isNotEmpty",
  "isUnknown",
  "isKnown",
] as const;

export const RULE_BUILDER_COMMON_OPERATORS_BY_FIELD_TYPE: Record<
  FieldType,
  ConditionOperator[]
> = {
  string: ["contains", "equals", "starts_with"],
  numeric: ["gte", "lte", "equals"],
  enum: ["in", "not_in"],
  set: ["contains_any", "contains_all", "equals"],
  boolean: ["equals"],
  date: ["gte", "lte"],
};

export const RULE_VALUELESS_OPERATORS: ConditionOperator[] = [
  "is_null",
  "is_not_null",
];

export const RULE_BUILDER_SUGGESTED_FIELD_MAX_OPTIONS = 12;

export const RULE_SHADOW_SUBSET_OPERATORS: ConditionOperator[] = [
  "in",
  "contains_any",
];

export const RULE_PREVIEW_SAMPLE_SIZE = 50;

export const RULE_PREVIEW_EXAMPLE_CARDS = 6;

export const RULE_PREVIEW_STALE_MS = 5 * 60_000;
