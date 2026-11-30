import {
  BinCondition,
  BinRuleGroup,
  FieldMeta,
  formatPriceInCurrency,
  isRuleGroup,
  SCAN_RULE_PRICE_CURRENCY_BY_FIELD,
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
