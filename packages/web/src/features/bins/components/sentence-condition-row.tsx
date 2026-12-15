import { RuleFieldGroupSelect } from "@/features/bins/components/rule-field-group-select";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { useOfferedRuleFieldDefinitions } from "@/features/bins/api/rule-field-scope";
import { ConditionOperatorSelect } from "@/features/bins/components/condition-operator-select";
import { ConditionValueInput } from "@/features/bins/components/condition-value-input";
import { UnavailableRuleFieldLabel } from "@/features/bins/components/unavailable-rule-field-label";
import { useCollections } from "@/features/collections/api/use-collections";
import {
  CONDITION_FIELD_CLASS,
  CONDITION_SELECT_TRIGGER_CLASS,
  UNAVAILABLE_RULE_FIELD_ITEM_CLASS,
} from "@/lib/constants/bins";
import type { ConditionRowProps } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import {
  defaultRuleOperator,
  emptyRuleValue,
  isRuleConditionIncomplete,
  isScanRuleField,
  ruleBuilderFields,
  type FieldMeta,
} from "@magic-vault/shared";
import { IconX } from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function SentenceConditionRow({
  condition,
  onChange,
  onRemove,
}: ConditionRowProps) {
  const { t } = useTranslation("bins");
  const fieldDefinitions = useOfferedRuleFieldDefinitions();
  const { activeCollection } = useCollections();
  const fieldMeta = fieldDefinitions.find(
    (definition) => definition.field === condition.field,
  );
  const fields = useMemo(
    () => ruleBuilderFields(fieldDefinitions, condition.field),
    [fieldDefinitions, condition.field],
  );
  const orderedFields = useMemo(
    () => [...fields.suggested, ...fields.others],
    [fields],
  );
  const suggestedFieldKeys = useMemo(
    () => new Set(fields.suggested.map((definition) => definition.field)),
    [fields],
  );
  const isFreeformOptions =
    !!activeCollection?.lang &&
    activeCollection.lang !== "en" &&
    !isScanRuleField(condition.field, fieldDefinitions);
  const changeField = (nextMeta: FieldMeta) => {
    const operator = defaultRuleOperator(nextMeta);
    onChange({
      ...condition,
      field: nextMeta.field,
      operator,
      value: emptyRuleValue(nextMeta, operator),
    });
  };

  return (
    <div className="flex flex-col gap-1" data-tour="condition-row">
      <div className="flex flex-wrap items-start gap-1.5 max-md:rounded-lg max-md:bg-card max-md:p-2 max-md:ring-1 max-md:ring-border">
        <Combobox
          items={orderedFields}
          value={
            orderedFields.find((meta) => meta.field === condition.field) ??
            fieldMeta ??
            null
          }
          onValueChange={(meta: FieldMeta | null) => {
            if (meta) changeField(meta);
          }}
          itemToStringLabel={(meta: FieldMeta) => meta.label}
          isItemEqualToValue={(a: FieldMeta, b: FieldMeta) =>
            a?.field === b?.field
          }
        >
          <ComboboxInput
            aria-label={t("ruleBuilder.fieldLabel")}
            className={cn("min-w-28", CONDITION_FIELD_CLASS)}
            placeholder={t("conditionRow.selectPlaceholder")}
          />
          <ComboboxContent>
            <ComboboxEmpty>{t("conditionRow.noFields")}</ComboboxEmpty>
            <ComboboxList>
              {(meta: FieldMeta) => (
                <ComboboxItem
                  key={meta.field}
                  value={meta}
                  disabled={!!meta.unavailableReason}
                  className={UNAVAILABLE_RULE_FIELD_ITEM_CLASS}
                >
                  <UnavailableRuleFieldLabel fieldMeta={meta} />
                  {!meta.unavailableReason && suggestedFieldKeys.has(meta.field) && (
                    <span className="shrink-0 text-xs text-foreground/70">
                      {t("ruleBuilder.commonFields")}
                    </span>
                  )}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>

        {fieldMeta && (
          <RuleFieldGroupSelect
            condition={condition}
            fieldDefinitions={fieldDefinitions}
            onChange={onChange}
            className={cn("min-w-28", CONDITION_SELECT_TRIGGER_CLASS)}
          />
        )}

        {fieldMeta && (
          <ConditionOperatorSelect
            condition={condition}
            fieldMeta={fieldMeta}
            onChange={onChange}
            className={cn("min-w-28", CONDITION_SELECT_TRIGGER_CLASS)}
          />
        )}

        {fieldMeta && (
          <ConditionValueInput
            condition={condition}
            fieldMeta={fieldMeta}
            isFreeformOptions={isFreeformOptions}
            onChange={(value) => onChange({ ...condition, value })}
            usesSearchableValues
          />
        )}

        <Button
          aria-label={t("common:a11y.removeCondition")}
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          className="shrink-0"
        >
          <IconX />
        </Button>
      </div>
      {fieldMeta?.isDeprecated && (
        <p className="text-xs text-foreground/70">
          {t("deprecatedRuleField.hint")}
        </p>
      )}
      {isRuleConditionIncomplete(condition) && (
        <p className="text-xs text-foreground/70">
          {t("ruleBuilder.pickValueHint")}
        </p>
      )}
    </div>
  );
}
