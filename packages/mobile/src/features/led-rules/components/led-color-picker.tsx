import { LED_RULE_COLOR_KEYS, LED_RULE_COLOR_SWATCHES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { LED_RULE_COLOR_SWATCH_SIZE } from "@/lib/constants/led-rules";
import { CONTROL_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { LedColorPickerProps } from "@/lib/interfaces/led-rules";

export function LedColorPicker({ label, value, onChange }: LedColorPickerProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText weight="medium">{label}</AppText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}
      >
        {LED_RULE_COLOR_KEYS.map((color) => {
          const selected = value === color;
          return (
            <Pressable
              key={color}
              accessibilityRole="radio"
              accessibilityLabel={t(`settings.ledRules.colors.${color}`)}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(color)}
              style={({ pressed }) => ({
                minHeight: MIN_TOUCH_TARGET,
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
                paddingHorizontal: SPACING.md,
                borderRadius: CONTROL_RADIUS,
                borderWidth: selected ? 2 : 1,
                borderColor: selected ? colors.foreground : colors.border,
                backgroundColor: selected ? colors.primarySelected : colors.card,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View
                accessible={false}
                style={{
                  width: LED_RULE_COLOR_SWATCH_SIZE,
                  height: LED_RULE_COLOR_SWATCH_SIZE,
                  borderRadius: RADIUS.full,
                  backgroundColor: LED_RULE_COLOR_SWATCHES[color],
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
              <AppText size="sm" weight={selected ? "semibold" : "regular"}>
                {t(`settings.ledRules.colors.${color}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
