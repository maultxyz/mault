import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ConditionOperatorSelectProps } from "@/lib/interfaces/bins";
import {
  COUNT_OPERATORS,
  emptyRuleValue,
  ruleBuilderOperators,
  ruleOperatorLabelKey,
  type ConditionOperator,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ConditionOperatorSelect({
  condition,
  fieldMeta,
  onChange,
  className,
}: ConditionOperatorSelectProps) {
  const { t } = useTranslation("bins");
  const operators = ruleBuilderOperators(fieldMeta, condition.operator);

  const changeOperator = (operator: ConditionOperator) => {
    const emptyValue = emptyRuleValue(fieldMeta, operator);
    const keepsValue =
      Array.isArray(emptyValue) === Array.isArray(condition.value) &&
      COUNT_OPERATORS.includes(operator) ===
        COUNT_OPERATORS.includes(condition.operator);
    onChange({
      ...condition,
      operator,
      value: keepsValue ? condition.value : emptyValue,
    });
  };

  return (
    <Select
      value={condition.operator}
      onValueChange={(next) => {
        if (next) changeOperator(next as ConditionOperator);
      }}
    >
      <SelectTrigger
        aria-label={t("conditionRow.operatorLabel")}
        className={className}
      >
        <SelectValue>
          {t(
            `ruleBuilder.operators.${ruleOperatorLabelKey(condition.operator, fieldMeta.type)}`,
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {operators.common.map((operator) => (
            <SelectItem key={operator.value} value={operator.value}>
              {t(`ruleBuilder.operators.${operator.labelKey}`)}
            </SelectItem>
          ))}
        </SelectGroup>
        {operators.more.length > 0 && (
          <>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>{t("ruleBuilder.moreOperators")}</SelectLabel>
              {operators.more.map((operator) => (
                <SelectItem key={operator.value} value={operator.value}>
                  {t(`ruleBuilder.operators.${operator.labelKey}`)}
                </SelectItem>
              ))}
            </SelectGroup>
          </>
        )}
      </SelectContent>
    </Select>
  );
}
