import { useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Input } from "@/components/ui/input";
import { SPACING } from "@/lib/constants/theme";
import type { SliderNumberInputProps } from "@/lib/interfaces/ui";
import { formatTypedSliderValue, typedSliderValue } from "@magic-vault/shared";

export function SliderNumberInput({
  value,
  min,
  max,
  decimals = 0,
  unit,
  accessibilityLabel,
  disabled,
  onCommit,
}: SliderNumberInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const shownValue = formatTypedSliderValue(value, decimals);

  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    const next = typedSliderValue(draft, { min, max, decimals });
    if (next !== null && next !== Number(shownValue)) onCommit(next);
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
      <Input
        compact
        editable={!disabled}
        accessibilityLabel={accessibilityLabel}
        keyboardType={decimals > 0 || min < 0 ? "numbers-and-punctuation" : "number-pad"}
        returnKeyType="done"
        value={draft ?? shownValue}
        onChangeText={setDraft}
        onSubmitEditing={commit}
        onBlur={commit}
      />
      {unit ? (
        <AppText size="xs" tone="secondary">
          {unit}
        </AppText>
      ) : null}
    </View>
  );
}
