import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Slider } from "@/components/ui/slider";
import { SliderNumberInput } from "@/components/ui/slider-number-input";
import { SPACING } from "@/lib/constants/theme";
import type { SliderFieldProps } from "@/lib/interfaces/ui";

export function SliderField({ label, description, valueLabel, numberInput, children, ...slider }: SliderFieldProps) {
  return (
    <View style={{ gap: SPACING.xs }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: numberInput ? "center" : "baseline",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <AppText size="xs" weight="medium" style={{ flex: 1 }}>
          {label}
        </AppText>
        {numberInput ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
            {numberInput.note ? (
              <AppText size="xs" tone="secondary">
                {numberInput.note}
              </AppText>
            ) : null}
            <SliderNumberInput
              accessibilityLabel={label}
              value={numberInput.value ?? slider.value}
              min={numberInput.min ?? slider.min}
              max={numberInput.max ?? slider.max}
              decimals={numberInput.decimals}
              unit={numberInput.unit}
              disabled={slider.disabled}
              onCommit={numberInput.onCommit ?? slider.onValueChange}
            />
          </View>
        ) : (
          <AppText size="xs" weight="semibold">
            {valueLabel}
          </AppText>
        )}
      </View>
      {description ? (
        <AppText size="xs" tone="secondary">
          {description}
        </AppText>
      ) : null}
      <Slider accessibilityValueText={valueLabel} {...slider} />
      {children}
    </View>
  );
}
