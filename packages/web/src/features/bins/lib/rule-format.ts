import {
  BinCondition,
  BinRuleGroup,
  FieldMeta,
  formatPriceInCurrency,
  isRuleGroup,
  RULE_VALUELESS_OPERATORS,
  SCAN_RULE_PRICE_CURRENCY_BY_FIELD,
  summarizeRuleCondition,
  type RuleValueListJoin,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function formatRuleCondition(
  condition: BinCondition,
  fieldDefinitions: FieldMeta[],
): string {
  const fieldMeta = fieldDefinitions.find((f) => f.field === condition.field);
  const fieldLabel = fieldMeta?.label ?? condition.field;
  const opMeta = fieldMeta?.operators.find(
    (o) => o.value === condition.operator,
  );
  const opLabel = opMeta?.label ?? condition.operator;

  if (condition.operator === "is_null" || condition.operator === "is_not_null") {
    return `${fieldLabel} ${opLabel}`;
  }

  let valueStr: string;
  if (Array.isArray(condition.value)) {
    const labels = condition.value.map((v) => {
      const opt = fieldMeta?.options?.find((o) => o.value === v);
      return opt?.label ?? v;
    });
    valueStr = `[${labels.join(", ")}]`;
  } else if (condition.field === "price_usd") {
    valueStr = `$${condition.value}`;
  } else if (
    SCAN_RULE_PRICE_CURRENCY_BY_FIELD[condition.field] &&
    Number.isFinite(Number(condition.value))
  ) {
    valueStr = formatPriceInCurrency(
      Number(condition.value),
      SCAN_RULE_PRICE_CURRENCY_BY_FIELD[condition.field],
    );
  } else {
    const opt = fieldMeta?.options?.find(
      (o) => o.value === String(condition.value),
    );
    valueStr = opt?.label ?? String(condition.value);
  }

  return `${fieldLabel} ${opLabel} ${valueStr}`;
}

export function formatRuleGroup(
  group: BinRuleGroup,
  fieldDefinitions: FieldMeta[],
  t: TFunction<"bins">,
): string {
  if (group.conditions.length === 0) return t("ruleSummary.noConditions");

  const parts = group.conditions.map((item) => {
    if (isRuleGroup(item)) {
      return `(${formatRuleGroup(item, fieldDefinitions, t)})`;
    }
    return formatRuleCondition(item, fieldDefinitions);
  });

  const joiner =
    group.combinator === "and"
      ? ` ${t("and")} `
      : ` ${t("or")} `;
  return parts.join(joiner);
}

function joinRuleValues(
  values: string[],
  join: RuleValueListJoin,
  t: TFunction<"bins">,
): string {
  if (values.length === 0) return t("ruleBuilder.missingValue");
  if (values.length === 1) return values[0];
  return t(join === "and" ? "ruleBuilder.listAnd" : "ruleBuilder.listOr", {
    items: values.slice(0, -1).join(", "),
    last: values[values.length - 1],
    interpolation: { escapeValue: false },
  });
}

export function formatRuleConditionSentence(
  condition: BinCondition,
  fieldDefinitions: FieldMeta[],
  t: TFunction<"bins">,
): string {
  const summary = summarizeRuleCondition(condition, fieldDefinitions);
  const operator = t(`ruleBuilder.operators.${summary.operatorLabelKey}`);
  if (RULE_VALUELESS_OPERATORS.includes(condition.operator)) {
    return t("ruleBuilder.sentenceWithoutValue", {
      field: summary.fieldLabel,
      operator,
      interpolation: { escapeValue: false },
    });
  }
  return t("ruleBuilder.sentence", {
    field: summary.fieldLabel,
    operator,
    value: joinRuleValues(
      summary.values.filter((value) => value !== ""),
      summary.valueListJoin,
      t,
    ),
    interpolation: { escapeValue: false },
  });
}

export function formatRuleGroupSentences(
  group: BinRuleGroup,
  fieldDefinitions: FieldMeta[],
  t: TFunction<"bins">,
): string[] {
  return group.conditions.map((item) =>
    isRuleGroup(item)
      ? `(${formatRuleGroupSentence(item, fieldDefinitions, t)})`
      : formatRuleConditionSentence(item, fieldDefinitions, t),
  );
}

export function formatRuleGroupSentence(
  group: BinRuleGroup,
  fieldDefinitions: FieldMeta[],
  t: TFunction<"bins">,
): string {
  if (group.conditions.length === 0) return t("ruleSummary.noConditions");
  return formatRuleGroupSentences(group, fieldDefinitions, t).join(
    t(group.combinator === "and" ? "ruleBuilder.joinAll" : "ruleBuilder.joinAny"),
  );
}
