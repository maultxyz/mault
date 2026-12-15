import {
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
} from "./constants/sort-bins.constant";
import {
  DEFAULT_BIN_COPY_RULE_FIELD_LABELS,
  SCAN_RULE_BIN_COPIES_FIELD_PREFIX,
  SCAN_RULE_BIN_COPIES_KEY,
  SCAN_RULE_BIN_COPIES_OPERATORS,
  SCAN_RULE_ROOT,
} from "./constants/scan-rule-fields.constant";
import type {
  BinCopyCounts,
  BinCopyRuleFieldLabels,
} from "./interfaces/scan-rule-fields.interface";
import type {
  BinCondition,
  BinConfig,
  BinRuleGroup,
  ConditionField,
  FieldMeta,
} from "./interfaces/sort-bins.interface";
import { isRuleGroup } from "./interfaces/sort-bins.interface";

function binCopiesPathKey(copiesBy: string): string {
  return encodeURIComponent(copiesBy).replace(/\./g, "%2E");
}

export function binCopiesField(copiesBy: string): ConditionField {
  return `${SCAN_RULE_BIN_COPIES_FIELD_PREFIX}${copiesBy}`;
}

export function binCopiesByOfField(field: ConditionField): string | null {
  return field.startsWith(SCAN_RULE_BIN_COPIES_FIELD_PREFIX)
    ? field.slice(SCAN_RULE_BIN_COPIES_FIELD_PREFIX.length) || null
    : null;
}

export function isBinCopyRuleField(field: ConditionField): boolean {
  return binCopiesByOfField(field) !== null;
}

function binCopyFieldMeta(
  copiesBy: string,
  label: string,
  groupLabel?: string,
  optionLabel?: string,
): FieldMeta {
  return {
    field: binCopiesField(copiesBy),
    label,
    ...(groupLabel && optionLabel
      ? { ruleFieldGroup: { key: SCAN_RULE_BIN_COPIES_KEY, label: groupLabel, optionLabel } }
      : {}),
    type: "numeric",
    path: `${SCAN_RULE_ROOT}.${SCAN_RULE_BIN_COPIES_KEY}.${binCopiesPathKey(copiesBy)}`,
    operators: SCAN_RULE_BIN_COPIES_OPERATORS,
  };
}

export function binCopyRuleFieldMeta(field: ConditionField): FieldMeta | null {
  const copiesBy = binCopiesByOfField(field);
  return copiesBy === null ? null : binCopyFieldMeta(copiesBy, field);
}

function binCopiesByCardFields(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  return fieldDefinitions.filter(
    (meta) =>
      meta.field !== "name" &&
      !meta.path.startsWith(`${SCAN_RULE_ROOT}.`) &&
      !isBinCopyRuleField(meta.field),
  );
}

export function binCopyRuleFieldDefinitions(
  fieldDefinitions: FieldMeta[],
  labels: BinCopyRuleFieldLabels = DEFAULT_BIN_COPY_RULE_FIELD_LABELS,
): FieldMeta[] {
  return [
    binCopyFieldMeta(REPACK_UNIQUE_BY_PRINTING, labels.printing, labels.copies, labels.samePrinting),
    binCopyFieldMeta(REPACK_UNIQUE_BY_NAME, labels.name, labels.copies, labels.sameName),
    ...binCopiesByCardFields(fieldDefinitions).map((meta) =>
      binCopyFieldMeta(meta.field, labels.field(meta.label), labels.copies, labels.sameField(meta.label)),
    ),
  ];
}

export function withBinCopyRuleFields(
  fieldDefinitions: FieldMeta[],
  labels?: BinCopyRuleFieldLabels,
): FieldMeta[] {
  const taken = new Set(fieldDefinitions.map((meta) => meta.field));
  return [
    ...fieldDefinitions,
    ...binCopyRuleFieldDefinitions(fieldDefinitions, labels).filter(
      (meta) => !taken.has(meta.field),
    ),
  ];
}

export function ruleGroupBinCopiesBy(group: BinRuleGroup): string[] {
  const copiesBy = new Set<string>();
  const collect = (item: BinRuleGroup) => {
    for (const condition of item.conditions) {
      if (isRuleGroup(condition)) collect(condition);
      else {
        const by = binCopiesByOfField(condition.field);
        if (by) copiesBy.add(by);
      }
    }
  };
  collect(group);
  return [...copiesBy];
}

export function usesBinCopyRules(
  configs: Pick<BinConfig, "rules" | "isDisabled" | "isCatchAll">[],
): boolean {
  return configs.some(
    (config) =>
      !config.isDisabled &&
      !config.isCatchAll &&
      ruleGroupBinCopiesBy(config.rules).length > 0,
  );
}

export function withBinCopies<T extends object>(ruleCard: T, counts: BinCopyCounts): T {
  const scan = (ruleCard as Record<string, unknown>)[SCAN_RULE_ROOT];
  return {
    ...ruleCard,
    [SCAN_RULE_ROOT]: {
      ...(scan && typeof scan === "object" ? scan : {}),
      [SCAN_RULE_BIN_COPIES_KEY]: Object.fromEntries(
        Object.entries(counts).map(([copiesBy, count]) => [binCopiesPathKey(copiesBy), count]),
      ),
    },
  };
}

export function rulesWithBinCopyLimit(
  rules: BinRuleGroup,
  maxCopies: number,
  maxCopiesBy: string | null | undefined,
  createId: () => string,
): BinRuleGroup {
  const condition: BinCondition = {
    id: createId(),
    field: binCopiesField(maxCopiesBy ?? REPACK_UNIQUE_BY_PRINTING),
    operator: "lt",
    value: maxCopies + 1,
  };
  if (rules.conditions.length === 0) return rules;
  if (rules.combinator === "and") {
    return { ...rules, conditions: [...rules.conditions, condition] };
  }
  return { id: createId(), combinator: "and", conditions: [rules, condition] };
}

function convertsBinCopyLimit(config: BinConfig, configs: BinConfig[]): boolean {
  return (
    config.maxCopies != null &&
    !config.isCatchAll &&
    !config.pickList &&
    config.overflowBin == null &&
    config.rules.conditions.length > 0 &&
    !configs.some((other) => other.overflowBin === config.binNumber)
  );
}

export function withBinCopyLimitsAsRules(configs: BinConfig[]): BinConfig[] {
  return configs.map((config) => {
    if (!convertsBinCopyLimit(config, configs)) return config;
    let idIndex = 0;
    const idPrefix = `${config.guid ?? config.binNumber}-copy-limit`;
    return {
      ...config,
      rules: rulesWithBinCopyLimit(
        config.rules,
        config.maxCopies!,
        config.maxCopiesBy,
        () => `${idPrefix}-${idIndex++}`,
      ),
      maxCopies: null,
      maxCopiesBy: null,
    };
  });
}
