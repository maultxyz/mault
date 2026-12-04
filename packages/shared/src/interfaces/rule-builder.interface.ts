import type {
  RULE_OPERATOR_LABEL_KEYS,
} from "../constants/rule-builder.constant";
import type {
  ConditionOperator,
  FieldMeta,
} from "./sort-bins.interface";

export type RuleOperatorLabelKey = (typeof RULE_OPERATOR_LABEL_KEYS)[number];

export type RuleValueListJoin = "or" | "and";

export interface RuleOperatorOption {
  value: ConditionOperator;
  labelKey: RuleOperatorLabelKey;
}

export interface RuleBuilderOperators {
  common: RuleOperatorOption[];
  more: RuleOperatorOption[];
}

export interface RuleBuilderFields {
  suggested: FieldMeta[];
  others: FieldMeta[];
}

export interface RuleConditionSummary {
  fieldLabel: string;
  operatorLabelKey: RuleOperatorLabelKey;
  values: string[];
  valueListJoin: RuleValueListJoin;
}

export type RuleWarning =
  | { kind: "noCatchAll"; binNumber: null }
  | { kind: "incomplete"; binNumber: number; conditionCount: number }
  | { kind: "shadowed"; binNumber: number; shadowedByBinNumber: number };

export type BinCheckStepKind =
  | "pickList"
  | "lowMatch"
  | "first"
  | "rules"
  | "everythingElse";

export interface BinCheckStep {
  binNumber: number;
  kind: BinCheckStepKind;
  isTiedWithPrevious: boolean;
}

export type CheckFirstMoveDirection = "earlier" | "later";
