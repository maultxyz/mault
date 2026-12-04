import { MultiValueCombobox } from "@/features/bins/components/multi-value-combobox";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONDITION_INPUT_CLASS,
  CONDITION_SELECT_TRIGGER_CLASS,
} from "@/lib/constants/bins";
import type { ConditionValueInputProps } from "@/lib/interfaces/bins";
import { cn, sortByLabel } from "@/lib/utils";
import {
  BOOLEAN_FIELD_OPTIONS,
  CONDITION_STRING_MAX_LENGTH,
  CONDITION_VALUE_NUMERIC_MAX,
  COUNT_OPERATORS,
  MULTI_VALUE_OPERATORS,
  ruleDateValue,
} from "@magic-vault/shared";
import { IconChevronDown } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function NumericConditionInput({
  value,
  onChange,
  ariaLabel,
}: {
  value: string | number;
  onChange: (value: string | number) => void;
  ariaLabel: string;
}) {
  const [draftText, setDraftText] = useState(() =>
    value === "" ? "" : String(value),
  );
  const draftMatchesValue =
    draftText === "" ? value === "" : Number(draftText) === value;

  return (
    <Input
      type="number"
      aria-label={ariaLabel}
      step="any"
      placeholder="0"
      max={CONDITION_VALUE_NUMERIC_MAX}
      className={cn("min-w-24 flex-1", CONDITION_INPUT_CLASS)}
      value={draftMatchesValue ? draftText : String(value)}
      onChange={(e) => {
        const raw = e.target.value;
        setDraftText(raw);
        onChange(raw === "" ? "" : Number(raw));
      }}
    />
  );
}

function FreeformMultiInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  const [text, setText] = useState(() => value.join(", "));

  return (
    <Input
      type="text"
      aria-label={ariaLabel}
      placeholder={placeholder}
      className={cn("min-w-24 flex-1", CONDITION_INPUT_CLASS)}
      value={text}
      onChange={(e) => {
        const next = e.target.value;
        setText(next);
        onChange(
          next
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

function MultiSelect({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const { t } = useTranslation("bins");
  const selectedLabels = options
    .filter((opt) => value.includes(opt.value))
    .map((opt) => opt.label);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: "outline" }),
          "min-w-24 flex-1",
        )}
      >
        <span className="truncate flex-1 text-left">
          {selectedLabels.length > 0
            ? selectedLabels.join(", ")
            : t("conditionRow.selectPlaceholder")}
        </span>
        <IconChevronDown className="size-4 opacity-50 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {sortByLabel(options).map((opt) => (
          <DropdownMenuCheckboxItem
            key={opt.value}
            checked={value.includes(opt.value)}
            onSelect={(e) => e.preventDefault()}
            onClick={() => {
              if (value.includes(opt.value)) {
                onChange(value.filter((v) => v !== opt.value));
              } else {
                onChange([...value, opt.value]);
              }
            }}
          >
            {opt.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ConditionValueInput({
  condition,
  fieldMeta,
  isFreeformOptions,
  onChange: handleValueChange,
  usesSearchableValues = false,
}: ConditionValueInputProps) {
  const { t } = useTranslation("bins");
  if (condition.operator === "is_null" || condition.operator === "is_not_null") {
    return null;
  }

  if (COUNT_OPERATORS.includes(condition.operator)) {
    return (
      <Input
        type="number"
        aria-label={t("conditionRow.valueLabel")}
        min={0}
        step={1}
        placeholder="0"
        className={cn("min-w-24 flex-1", CONDITION_INPUT_CLASS)}
        value={condition.value === "" ? "" : String(condition.value)}
        onChange={(e) => {
          const raw = e.target.value;
          handleValueChange(raw === "" ? "" : Number(raw));
        }}
      />
    );
  }

  const isMulti =
    MULTI_VALUE_OPERATORS.includes(condition.operator) ||
    (fieldMeta.type === "set" &&
      (condition.operator === "equals" ||
        condition.operator === "not_equals"));
  if (fieldMeta.type === "boolean") {
    const options = fieldMeta.options ?? BOOLEAN_FIELD_OPTIONS;
    return (
      <Select
        value={String(condition.value)}
        onValueChange={(val) => handleValueChange(val as string)}
      >
        <SelectTrigger
          aria-label={t("conditionRow.valueLabel")}
          className={cn("min-w-24 flex-1", CONDITION_SELECT_TRIGGER_CLASS)}
        >
          <SelectValue placeholder={t("conditionRow.selectPlaceholder")}>
            {options.find((opt) => opt.value === String(condition.value))?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (fieldMeta.type === "date") {
    return (
      <Input
        type="date"
        aria-label={t("conditionRow.valueLabel")}
        className={cn("min-w-24 flex-1", CONDITION_INPUT_CLASS)}
        value={ruleDateValue(condition.value) ?? ""}
        onChange={(e) => handleValueChange(e.target.value)}
      />
    );
  }

  const isOptionsField =
    (fieldMeta.type === "enum" || fieldMeta.type === "set") &&
    !!fieldMeta.options;

  if (isOptionsField && isFreeformOptions && isMulti) {
    const arrValue = Array.isArray(condition.value) ? condition.value : [];
    return (
      <FreeformMultiInput
        key={`${condition.field}:${condition.operator}`}
        value={arrValue}
        onChange={handleValueChange}
        placeholder={t("conditionRow.freeformMultiPlaceholder")}
        ariaLabel={t("conditionRow.valueLabel")}
      />
    );
  }

  if (isOptionsField && !isFreeformOptions) {
    if (isMulti) {
      const arrValue = Array.isArray(condition.value) ? condition.value : [];
      return usesSearchableValues ? (
        <MultiValueCombobox
          options={fieldMeta.options!}
          value={arrValue}
          onChange={handleValueChange}
        />
      ) : (
        <MultiSelect
          options={fieldMeta.options!}
          value={arrValue}
          onChange={handleValueChange}
        />
      );
    }

    return (
      <Select
        value={String(condition.value)}
        onValueChange={(val) => handleValueChange(val as string)}
      >
        <SelectTrigger
          aria-label={t("conditionRow.valueLabel")}
          className={cn("min-w-24 flex-1", CONDITION_SELECT_TRIGGER_CLASS)}
        >
          <SelectValue placeholder={t("conditionRow.selectPlaceholder")}>
            {
              fieldMeta.options!.find(
                (opt) => opt.value === String(condition.value),
              )?.label
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {sortByLabel(fieldMeta.options!).map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (fieldMeta.type === "numeric") {
    return (
      <NumericConditionInput
        key={`${condition.field}:${condition.operator}`}
        value={Array.isArray(condition.value) ? "" : condition.value}
        onChange={handleValueChange}
        ariaLabel={t("conditionRow.valueLabel")}
      />
    );
  }

  return (
    <Input
      type="text"
      aria-label={t("conditionRow.valueLabel")}
      placeholder={t("conditionRow.valuePlaceholder")}
      maxLength={CONDITION_STRING_MAX_LENGTH}
      className={cn("min-w-24 flex-1", CONDITION_INPUT_CLASS)}
      value={String(condition.value)}
      onChange={(e) => handleValueChange(e.target.value)}
    />
  );
}
