import { LED_RULE_COLOR_SWATCHES, LED_RULE_TOTAL_DURATION_MS_MAX, ledRuleTotalDurationMs } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { LED_STEP_CHIP_DOT_SIZE } from "@/lib/constants/led-rules";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { LedStepChipsProps } from "@/lib/interfaces/led-rules";

export function LedStepChips({ steps, selectedStep, canAddStep, onSelect, onAdd }: LedStepChipsProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const totalMs = ledRuleTotalDurationMs(steps);

  return (
    <View style={{ gap: SPACING.xs }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SPACING.sm }}>
        {steps.map((step, index) => {
          const selected = index === selectedStep;
          const seconds = t("settings.ledRules.seconds", { value: step.durationMs / 1000 });
          return (
            <Pressable
              key={index}
              accessibilityRole="tab"
              accessibilityLabel={t("settings.ledRules.stepChip", { number: index + 1, seconds })}
              accessibilityState={{ selected }}
              onPress={() => onSelect(index)}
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
              <AppText size="sm" weight="semibold">
                {index + 1}
              </AppText>
              <View
                accessible={false}
                style={{
                  width: LED_STEP_CHIP_DOT_SIZE,
                  height: LED_STEP_CHIP_DOT_SIZE,
                  borderRadius: LED_STEP_CHIP_DOT_SIZE / 2,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: LED_RULE_COLOR_SWATCHES[step.color],
                }}
              />
              <AppText size="sm" tone="secondary">
                {seconds}
              </AppText>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("settings.ledRules.addStep")}
          accessibilityState={{ disabled: !canAddStep }}
          disabled={!canAddStep}
          onPress={onAdd}
          style={({ pressed }) => ({
            minHeight: MIN_TOUCH_TARGET,
            minWidth: MIN_TOUCH_TARGET,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: CONTROL_RADIUS,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.card,
            opacity: !canAddStep ? 0.4 : pressed ? 0.7 : 1,
          })}
        >
          <Icon name="plus" color={colors.foreground} />
        </Pressable>
      </ScrollView>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("settings.ledRules.totalDuration", {
          value: totalMs / 1000,
          max: LED_RULE_TOTAL_DURATION_MS_MAX / 1000,
        })}
      </AppText>
    </View>
  );
}
