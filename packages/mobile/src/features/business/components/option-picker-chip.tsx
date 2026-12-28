import { useState } from "react";
import { OptionSheet } from "@/components/ui/option-sheet";
import { FilterChip } from "@/features/collections/components/filter-chip";
import type { OptionPickerChipProps } from "@/lib/interfaces/business";

export function OptionPickerChip({ label, options, allValue, selected, onSelect, searchPlaceholder }: OptionPickerChipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === selected)?.label ?? label;
  return (
    <>
      <FilterChip
        label={selectedLabel}
        accessibilityLabel={`${label}: ${selectedLabel}`}
        selectionRole="button"
        selected={selected !== allValue}
        onPress={() => setIsOpen(true)}
      />
      <OptionSheet
        visible={isOpen}
        title={label}
        options={options}
        selected={[selected]}
        searchPlaceholder={searchPlaceholder}
        onSelect={(value) => {
          onSelect(value);
          setIsOpen(false);
        }}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
