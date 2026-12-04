import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { isRuleConditionIncomplete } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { describeCondition, describeConditionPlainly } from "@/features/rules/lib/rules";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import type { ConditionRowProps } from "@/lib/interfaces/rules";

export function ConditionRow({
  condition,
  fieldDefinitions,
  disabled = false,
  usesBuilder = false,
  onPress,
}: ConditionRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const { field, predicate } = usesBuilder
    ? describeConditionPlainly(condition, fieldDefinitions, t)
    : describeCondition(condition, fieldDefinitions);
  const needsValue = usesBuilder && isRuleConditionIncomplete(condition);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[`${field} ${predicate}`, needsValue ? t("rules.builder.pickValue") : null].filter(Boolean).join(", ")}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.md - 2,
        backgroundColor: pressed ? colors.tonal : "transparent",
      })}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText size="base" weight="semibold" numberOfLines={1}>
          {field}
        </AppText>
        <AppText size="sm" tone="secondary" numberOfLines={2}>
          {predicate}
        </AppText>
        {needsValue ? (
          <AppText size="xs" tone="warning" weight="medium">
            {t("rules.builder.pickValue")}
          </AppText>
        ) : null}
      </View>
      {!disabled ? <Icon name="chevron" size={16} color={colors.foregroundSecondary} /> : null}
    </Pressable>
  );
}
