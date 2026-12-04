import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import type { MultiValueComboboxProps } from "@/lib/interfaces/bins";
import { sortByLabel } from "@/lib/utils";
import type { FieldOption } from "@magic-vault/shared";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function MultiValueCombobox({
  options,
  value,
  onChange,
}: MultiValueComboboxProps) {
  const { t } = useTranslation("bins");
  const anchor = useComboboxAnchor();
  const sortedOptions = useMemo(() => sortByLabel(options), [options]);
  const selectedOptions = useMemo(
    () =>
      value.map(
        (selected) =>
          options.find((option) => option.value === selected) ?? {
            value: selected,
            label: selected,
          },
      ),
    [options, value],
  );

  return (
    <Combobox
      multiple
      items={sortedOptions}
      value={selectedOptions}
      onValueChange={(next: FieldOption[]) =>
        onChange(next.map((option) => option.value))
      }
      itemToStringLabel={(option: FieldOption) => option.label}
      isItemEqualToValue={(a: FieldOption, b: FieldOption) =>
        a?.value === b?.value
      }
    >
      <ComboboxChips ref={anchor} className="min-w-40 flex-1 max-md:min-h-10">
        <ComboboxValue>
          {(selected: FieldOption[]) => (
            <>
              {selected.map((option) => (
                <ComboboxChip key={option.value} aria-label={option.label}>
                  {option.label}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                aria-label={t("conditionRow.valueLabel")}
                placeholder={
                  selected.length === 0 ? t("ruleBuilder.pickValue") : undefined
                }
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>{t("ruleBuilder.noValues")}</ComboboxEmpty>
        <ComboboxList>
          {(option: FieldOption) => (
            <ComboboxItem key={option.value} value={option}>
              <span className="truncate">{option.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
