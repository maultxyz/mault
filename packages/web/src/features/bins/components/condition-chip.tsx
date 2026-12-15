import { RuleFieldGroupSelect } from "@/features/bins/components/rule-field-group-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { ConditionOperatorSelect } from "@/features/bins/components/condition-operator-select";
import { ConditionValueInput } from "@/features/bins/components/condition-value-input";
import { formatRuleConditionSentence } from "@/features/bins/lib/rule-format";
import { useCollections } from "@/features/collections/api/use-collections";
import type { ConditionChipProps } from "@/lib/interfaces/bins";
import {
  isRuleConditionIncomplete,
  isScanRuleField,
  RULE_BUILDER_SUGGESTED_FIELD_MAX_OPTIONS,
} from "@magic-vault/shared";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ConditionChip({
  condition,
  isOpen,
  onOpenChange,
  onChange,
  onRemove,
}: ConditionChipProps) {
  const { t } = useTranslation("bins");
  const { ruleFieldDefinitions } = useBinConfigs();
  const { activeCollection } = useCollections();
  const fieldMeta = ruleFieldDefinitions.find(
    (definition) => definition.field === condition.field,
  );
  const sentence = formatRuleConditionSentence(
    condition,
    ruleFieldDefinitions,
    t,
  );
  const isFreeformOptions =
    !!activeCollection?.lang &&
    activeCollection.lang !== "en" &&
    !isScanRuleField(condition.field, ruleFieldDefinitions);
  const options = fieldMeta?.options ?? [];
  const selectedValues = Array.isArray(condition.value) ? condition.value : null;
  const showsChecklist =
    !!selectedValues &&
    !isFreeformOptions &&
    options.length > 0 &&
    options.length <= RULE_BUILDER_SUGGESTED_FIELD_MAX_OPTIONS;

  return (
    <span className="inline-flex max-w-full items-center rounded-lg bg-foreground/6">
      <Popover open={isOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              className="h-auto min-w-0 shrink whitespace-normal text-left"
            />
          }
        >
          {sentence}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 gap-2">
          <PopoverTitle>
            {fieldMeta?.ruleFieldGroup?.label ?? fieldMeta?.label ?? condition.field}
          </PopoverTitle>
          {fieldMeta && (
            <>
              {fieldMeta.ruleFieldGroup && (
                <div className="flex items-center gap-1.5">
                  <RuleFieldGroupSelect
                    condition={condition}
                    fieldDefinitions={ruleFieldDefinitions}
                    onChange={onChange}
                    className="min-w-0 flex-1"
                  />
                </div>
              )}
              <ConditionOperatorSelect
                condition={condition}
                fieldMeta={fieldMeta}
                onChange={onChange}
                className="w-full"
              />
              {showsChecklist ? (
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="sr-only">
                    {t("ruleBuilder.pickValue")}
                  </legend>
                  {options.map((option) => {
                    const checked = selectedValues.includes(option.value);
                    return (
                      <Label
                        key={option.value}
                        className="flex items-center gap-2 font-normal"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(next) =>
                            onChange({
                              ...condition,
                              value:
                                next === true
                                  ? [...selectedValues, option.value]
                                  : selectedValues.filter(
                                      (value) => value !== option.value,
                                    ),
                            })
                          }
                        />
                        {option.label}
                      </Label>
                    );
                  })}
                </fieldset>
              ) : (
                <ConditionValueInput
                  condition={condition}
                  fieldMeta={fieldMeta}
                  isFreeformOptions={isFreeformOptions}
                  onChange={(value) => onChange({ ...condition, value })}
                  usesSearchableValues
                />
              )}
              {isRuleConditionIncomplete(condition) && (
                <p className="text-xs text-foreground/70">
                  {t("ruleBuilder.pickValueHint")}
                </p>
              )}
            </>
          )}
          <div className="flex justify-end">
            <Button type="button" onClick={() => onOpenChange(false)}>
              {t("ruleBuilder.flow.done")}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t("ruleBuilder.flow.removeChip", { rule: sentence })}
        onClick={onRemove}
      >
        <IconX />
      </Button>
    </span>
  );
}
