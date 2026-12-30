import { Host, Slider as SwiftUISlider } from "@expo/ui/swift-ui";
import {
  accessibilityLabel as accessibilityLabelModifier,
  accessibilityValue as accessibilityValueModifier,
  disabled as disabledModifier,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { useNativeColorScheme } from "@/hooks/use-native-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import type { SliderProps } from "@/lib/interfaces/ui";

export function Slider({
  value,
  min,
  max,
  step = 1,
  disabled = false,
  accessibilityLabel,
  accessibilityValueText,
  onValueChange,
}: SliderProps) {
  const colors = useTheme();
  const colorScheme = useNativeColorScheme();
  const changeValue = (next: number) => {
    const stepped = Number((Math.round((next - min) / step) * step + min).toFixed(6));
    const clamped = Math.min(max, Math.max(min, stepped));
    if (clamped !== value) onValueChange(clamped);
  };

  return (
    <Host colorScheme={colorScheme} ignoreSafeArea="all" matchContents={{ vertical: true }} style={{ alignSelf: "stretch" }}>
      <SwiftUISlider
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={changeValue}
        modifiers={[
          tint(colors.primary),
          disabledModifier(disabled),
          accessibilityLabelModifier(accessibilityLabel),
          ...(accessibilityValueText ? [accessibilityValueModifier(accessibilityValueText)] : []),
        ]}
      />
    </Host>
  );
}
