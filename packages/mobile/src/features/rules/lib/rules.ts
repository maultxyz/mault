import { MULTI_VALUE_OPERATORS } from "@magic-vault/shared";
import * as Crypto from "expo-crypto";
import type { TFunction } from "i18next";
import {
  COUNT_OPERATORS,
  createDefaultRuleCondition,
  getAlphabetPassLabels,
  getCatchAllBin,
  getOrderSortPass,
  isRuleGroup,
  offeredRuleFields,
  summarizeRuleCondition,
  type BinCondition,
  type BinConfig,
  type BinRuleGroup,
  type BinSet,
  type BinSetMode,
  type FieldMeta,
  type RuleValueListJoin,
  type RuleWarning,
} from "@magic-vault/shared";
import { VALUELESS_OPERATORS } from "@/lib/constants/rules";
import type { ConditionDescription } from "@/lib/interfaces/rules";

export function sortFields(fields: FieldMeta[]): FieldMeta[] {
  return [...fields].sort((a, b) => a.label.localeCompare(b.label));
}

export function defaultValueFor(meta: FieldMeta | undefined, operator: BinCondition["operator"]): BinCondition["value"] {
  if (!meta || COUNT_OPERATORS.includes(operator)) return "";
  if (MULTI_VALUE_OPERATORS.includes(operator)) return [];
  if (meta.type === "set" && (operator === "equals" || operator === "not_equals")) return [];
  return "";
}

export function createCondition(fields: FieldMeta[]): BinCondition {
  const meta = sortFields(offeredRuleFields(fields))[0];
  const operator = meta?.operators[0]?.value ?? "equals";
  return {
    id: Crypto.randomUUID(),
    field: meta?.field ?? "",
    operator,
    value: defaultValueFor(meta, operator),
  };
}

export function createGroup(fields: FieldMeta[]): BinRuleGroup {
  return { id: Crypto.randomUUID(), combinator: "and", conditions: [createCondition(fields)] };
}

export function emptyRules(): BinRuleGroup {
  return { id: Crypto.randomUUID(), combinator: "and", conditions: [] };
}

export function countConditions(group: BinRuleGroup): number {
  return group.conditions.reduce((sum, item) => sum + (isRuleGroup(item) ? countConditions(item) : 1), 0);
}

export function isMultiValue(meta: FieldMeta | undefined, operator: BinCondition["operator"]): boolean {
  return (
    MULTI_VALUE_OPERATORS.includes(operator) ||
    (meta?.type === "set" && (operator === "equals" || operator === "not_equals"))
  );
}

export function needsValue(operator: BinCondition["operator"]): boolean {
  return !VALUELESS_OPERATORS.includes(operator);
}

export function describeCondition(condition: BinCondition, fields: FieldMeta[]): ConditionDescription {
  const meta = fields.find((f) => f.field === condition.field);
  const opLabel = meta?.operators.find((o) => o.value === condition.operator)?.label ?? condition.operator;
  const label = (value: string) => meta?.options?.find((o) => o.value === value)?.label ?? value;
  const valueText = !needsValue(condition.operator)
    ? ""
    : Array.isArray(condition.value)
      ? condition.value.map(label).join(", ")
      : label(String(condition.value));
  return { field: meta?.label ?? condition.field, predicate: [opLabel, valueText].filter(Boolean).join(" ") };
}

export function isConditionComplete(condition: BinCondition): boolean {
  if (!condition.field) return false;
  if (!needsValue(condition.operator)) return true;
  return Array.isArray(condition.value) ? condition.value.length > 0 : String(condition.value).trim() !== "";
}

export function ruleChips(group: BinRuleGroup, fields: FieldMeta[], t: TFunction): string[] {
  return group.conditions.map((item) => {
    if (isRuleGroup(item)) return t("rules.groupChip", { count: countConditions(item) });
    const { field, predicate } = describeCondition(item, fields);
    return `${field} ${predicate}`;
  });
}

export function overflowSourcesFor(binNumber: number, bins: BinConfig[]): number[] {
  return bins.filter((b) => b.overflowBin === binNumber && b.binNumber !== binNumber).map((b) => b.binNumber);
}

export function overflowTargetsFor(binNumber: number, bins: BinConfig[]): number[] {
  return bins
    .filter(
      (b) =>
        b.binNumber !== binNumber &&
        !b.isCatchAll &&
        !b.pickList &&
        countConditions(b.rules) === 0 &&
        b.overflowBin == null,
    )
    .map((b) => b.binNumber);
}

export function binModeSummaries(
  set: BinSet | null | undefined,
  mode: BinSetMode,
  bins: BinConfig[],
  t: TFunction,
): Map<number, string> {
  const summaries = new Map<number, string>();
  if (!set) return summaries;
  if (mode === "alphabet") {
    const letters = getAlphabetPassLabels(bins, set.alphabetPass, set.alphabetPrefix);
    for (const bin of bins) {
      const letter = letters.get(bin.binNumber);
      summaries.set(
        bin.binNumber,
        bin.isCatchAll
          ? t("rules.catchAllDescription")
          : letter
            ? t("rules.binSummary.alphabetLetter", { letter })
            : t("rules.alphabet.unusedBin"),
      );
    }
  } else if (mode === "order-sort") {
    const groups = new Map((getOrderSortPass(set, bins)?.groups ?? []).map((group) => [group.binNumber, group]));
    for (const bin of bins) {
      const group = groups.get(bin.binNumber);
      summaries.set(
        bin.binNumber,
        bin.isCatchAll
          ? t("rules.catchAllDescription")
          : group
            ? t("rules.orderSort.binSummary", {
                first: group.firstPosition,
                last: group.lastPosition,
                from: group.firstName,
                to: group.lastName,
                count: group.cardCount,
              })
            : t("rules.alphabet.unusedBin"),
      );
    }
  } else if (mode === "chaos") {
    for (const bin of bins) {
      summaries.set(bin.binNumber, bin.isCatchAll ? t("rules.catchAllDescription") : t("rules.binSummary.chaos"));
    }
  } else if (mode === "scan-only") {
    const scannedBin = set.scanOnlyBin ?? getCatchAllBin(bins)?.binNumber;
    for (const bin of bins) {
      const isScannedBin = bin.binNumber === scannedBin;
      summaries.set(
        bin.binNumber,
        bin.isCatchAll
          ? isScannedBin
            ? t("rules.binSummary.scanOnlyEverything")
            : t("rules.binSummary.scanOnlyUnidentified")
          : isScannedBin
            ? t("rules.binSummary.scanOnlyScanned")
            : t("rules.binSummary.scanOnlyOff"),
      );
    }
  }
  return summaries;
}

export function modeLocksBinRules(mode: BinSetMode): boolean {
  return mode === "alphabet" || mode === "order-sort" || mode === "chaos" || mode === "repack" || mode === "auto-assign" || mode === "game-sort";
}

export function createBuilderCondition(fields: FieldMeta[]): BinCondition {
  return createDefaultRuleCondition(fields, () => Crypto.randomUUID()) ?? createCondition(fields);
}

export function joinRuleValues(values: string[], join: RuleValueListJoin, t: TFunction): string {
  if (values.length <= 1) return values[0] ?? "";
  return t(`rules.builder.list.${join}`, { items: values.slice(0, -1).join(", "), last: values[values.length - 1] });
}

export function describeConditionPlainly(condition: BinCondition, fields: FieldMeta[], t: TFunction): ConditionDescription {
  const summary = summarizeRuleCondition(condition, fields);
  const operatorLabel = t(`rules.builder.operators.${summary.operatorLabelKey}`);
  const valueText = joinRuleValues(summary.values, summary.valueListJoin, t);
  return { field: summary.fieldLabel, predicate: [operatorLabel, valueText].filter(Boolean).join(" ") };
}

export function summarizeRulesPlainly(group: BinRuleGroup, fields: FieldMeta[], t: TFunction): string {
  const parts = group.conditions.map((item) => {
    if (isRuleGroup(item)) return `(${summarizeRulesPlainly(item, fields, t)})`;
    const { field, predicate } = describeConditionPlainly(item, fields, t);
    return `${field} ${predicate}`;
  });
  return parts.join(t(group.combinator === "and" ? "rules.builder.joinAll" : "rules.builder.joinAny"));
}

export function ruleWarningText(warning: RuleWarning, t: TFunction): string {
  switch (warning.kind) {
    case "noCatchAll":
      return t("rules.builder.warnings.noCatchAll");
    case "incomplete":
      return t("rules.builder.warnings.incomplete", { bin: warning.binNumber });
    case "shadowed":
      return t("rules.builder.warnings.shadowed", { bin: warning.binNumber, other: warning.shadowedByBinNumber });
  }
}

export function parsePriceSteps(text: string): number[] {
  return text
    .split(/[\s;,]+/)
    .map((part) => Number(part))
    .filter((value) => Number.isFinite(value) && value > 0);
}
