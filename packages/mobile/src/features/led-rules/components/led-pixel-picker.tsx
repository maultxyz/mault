import { LED_RULE_ALL_PIXELS, LED_RULE_COLOR_SWATCHES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { LED_RULE_PIXEL_DOT_SIZE } from "@/lib/constants/led-rules";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { LedPixelPickerProps } from "@/lib/interfaces/led-rules";

export function LedPixelPicker({ value, color, onChange, error }: LedPixelPickerProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const selected = new Set(value);
  const toggle = (pixel: number) =>
    onChange(
      selected.has(pixel) ? value.filter((current) => current !== pixel) : [...value, pixel].sort((a, b) => a - b),
    );

  return (
    <View style={{ gap: SPACING.sm }}>
      <AppText size="sm" tone="secondary">
        {t("settings.ledRules.customLedsHint")}
      </AppText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs }}>
            {LED_RULE_ALL_PIXELS.map((pixel) => {
              const led = pixel + 1;
              const isSelected = selected.has(pixel);
              return (
                <Pressable
                  key={pixel}
                  accessibilityRole="checkbox"
                  accessibilityLabel={t("settings.ledRules.ledLabel", { led })}
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => toggle(pixel)}
                  style={({ pressed }) => ({
                    flexBasis: "22%",
                    flexGrow: 1,
                    minHeight: MIN_TOUCH_TARGET,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: SPACING.xs,
                    borderRadius: CONTROL_RADIUS,
                    borderWidth: isSelected ? 2 : 1,
                    borderColor: isSelected ? colors.foreground : colors.border,
                    backgroundColor: isSelected ? colors.primarySelected : colors.card,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  {isSelected ? (
                    <Icon name="check" size={LED_RULE_PIXEL_DOT_SIZE} color={colors.foreground} />
                  ) : null}
                  <View
                    accessible={false}
                    style={{
                      width: LED_RULE_PIXEL_DOT_SIZE,
                      height: LED_RULE_PIXEL_DOT_SIZE,
                      borderRadius: LED_RULE_PIXEL_DOT_SIZE / 2,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: isSelected ? LED_RULE_COLOR_SWATCHES[color] : "transparent",
                    }}
                  />
                  <AppText size="xs" weight={isSelected ? "semibold" : "regular"}>
                    {led}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
      {error ? (
        <AppText size="sm" tone="destructive" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
