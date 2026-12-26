import { useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { SPACING } from "@/lib/constants/theme";
import type { OptionPickerFieldProps } from "@/lib/interfaces/business";

export function OptionPickerField({
  label,
  options,
  selected,
  placeholder,
  onSelect,
  hint,
  searchPlaceholder,
  staysOpenOnSelect = false,
}: OptionPickerFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabels = options.filter((option) => selected.includes(option.value)).map((option) => option.label);
  return (
    <View style={{ gap: SPACING.xs }}>
      <SelectField
        label={label}
        value={selectedLabels.length > 0 ? selectedLabels.join(", ") : null}
        placeholder={placeholder}
        onPress={() => setIsOpen(true)}
      />
      {hint ? (
        <AppText size="xs" tone="secondary">
          {hint}
        </AppText>
      ) : null}
      <OptionSheet
        visible={isOpen}
        title={label}
        options={options}
        selected={selected}
        searchPlaceholder={searchPlaceholder}
        onSelect={(value) => {
          onSelect(value);
          if (!staysOpenOnSelect) setIsOpen(false);
        }}
        onClose={() => setIsOpen(false)}
      />
    </View>
  );
}
