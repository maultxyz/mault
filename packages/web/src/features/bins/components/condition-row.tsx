import { RuleFieldGroupSelect } from "@/features/bins/components/rule-field-group-select";
import type { ConditionRowProps } from "@/lib/interfaces/bins";
import {
  COUNT_OPERATORS,
  ConditionField,
  ConditionOperator,
  FieldMeta,
  isScanRuleField,
  offeredRuleFields,
} from "@magic-vault/shared";

import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOfferedRuleFieldDefinitions } from "@/features/bins/api/rule-field-scope";
import { ConditionValueInput } from "@/features/bins/components/condition-value-input";
import { UnavailableRuleFieldLabel } from "@/features/bins/components/unavailable-rule-field-label";
import { useCollections } from "@/features/collections/api/use-collections";
import {
  CONDITION_FIELD_CLASS,
  CONDITION_SELECT_TRIGGER_CLASS,
  UNAVAILABLE_RULE_FIELD_ITEM_CLASS,
} from "@/lib/constants/bins";
import { cn, sortByLabel } from "@/lib/utils";
import { IconX } from "@tabler/icons-react";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";

function getFieldMeta(
  field: ConditionField,
  fieldDefinitions: FieldMeta[],
): FieldMeta | undefined {
  return fieldDefinitions.find((f) => f.field === field);
}

export function ConditionRow({
  condition,
  onChange,
  onRemove,
}: ConditionRowProps) {
  const { t } = useTranslation("bins");
  const fieldDefinitions = useOfferedRuleFieldDefinitions();
  const { activeCollection } = useCollections();
  const fieldMeta = getFieldMeta(condition.field, fieldDefinitions);
  const sortedFields = useMemo(
    () => sortByLabel(offeredRuleFields(fieldDefinitions, condition.field)),
    [fieldDefinitions, condition.field],
  );
  const isFreeformOptions =
    !!activeCollection?.lang &&
    activeCollection.lang !== "en" &&
    !isScanRuleField(condition.field, fieldDefinitions);

  const handleFieldChange = useCallback(
    (field: ConditionField) => {
      const newMeta = getFieldMeta(field, fieldDefinitions);
      const defaultOp = newMeta?.operators[0]?.value ?? "equals";
      const defaultValue =
        newMeta?.type === "enum" || newMeta?.type === "set" ? [] : "";
      onChange({
        ...condition,
        field,
        operator: defaultOp,
        value: defaultValue,
      });
    },
    [condition, onChange, fieldDefinitions],
  );

  const handleOperatorChange = useCallback(
    (operator: ConditionOperator) => {
      const isCount = COUNT_OPERATORS.includes(operator);
      if (isCount === COUNT_OPERATORS.includes(condition.operator)) {
        onChange({ ...condition, operator });
        return;
      }
      const isList = fieldMeta?.type === "enum" || fieldMeta?.type === "set";
      onChange({
        ...condition,
        operator,
        value: !isCount && isList ? [] : "",
      });
    },
    [condition, onChange, fieldMeta],
  );

  const handleValueChange = useCallback(
    (value: string | number | string[]) => {
      onChange({ ...condition, value });
    },
    [condition, onChange],
  );

  return (
    <div
      className="flex flex-wrap items-start gap-1.5 max-md:rounded-lg max-md:bg-card max-md:p-2 max-md:ring-1 max-md:ring-border"
      data-tour="condition-row"
    >
      <Combobox
        items={sortedFields}
        value={
          sortedFields.find((meta) => meta.field === condition.field) ??
          fieldMeta ??
          null
        }
        onValueChange={(meta: FieldMeta | null) => {
          if (meta) handleFieldChange(meta.field);
        }}
        itemToStringLabel={(meta: FieldMeta) => meta.label}
        isItemEqualToValue={(a: FieldMeta, b: FieldMeta) =>
          a?.field === b?.field
        }
      >
        <ComboboxInput
          aria-label={t("conditionRow.fieldLabel")}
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
        <Select
          value={condition.operator}
          onValueChange={(val) =>
            handleOperatorChange(val as ConditionOperator)
          }
        >
          <SelectTrigger
            aria-label={t("conditionRow.operatorLabel")}
            className={cn("min-w-28", CONDITION_SELECT_TRIGGER_CLASS)}
          >
            <SelectValue>
              {
                fieldMeta.operators.find(
                  (op) => op.value === condition.operator,
                )?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {fieldMeta.operators.map((op) => (
              <SelectItem key={op.value} value={op.value}>
                {op.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {fieldMeta && (
        <ConditionValueInput
          condition={condition}
          fieldMeta={fieldMeta}
          isFreeformOptions={isFreeformOptions}
          onChange={handleValueChange}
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
      {fieldMeta?.isDeprecated && (
        <p className="w-full text-xs text-foreground/70">
          {t("deprecatedRuleField.hint")}
        </p>
      )}
    </div>
  );
}
