import { sortTestCardValueText } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { describeConditionPlainly } from "@/features/rules/lib/rules";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { SORT_TEST_CHECK_ICON_SIZE } from "@/lib/constants/rules";
import type { SortTestGroupChecksProps } from "@/lib/interfaces/rules";

export function SortTestGroupChecks({ check, fieldDefinitions }: SortTestGroupChecksProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View style={{ gap: SPACING.sm }}>
      {check.items.length > 1 ? (
        <AppText size="xs" tone="secondary">
          {check.group.combinator === "and" ? t("rules.sortTest.allMustMatch") : t("rules.sortTest.anyMustMatch")}
        </AppText>
      ) : null}
      {check.items.map((item, index) => {
        if (!("condition" in item)) {
          return (
            <View
              key={item.group.id ?? index}
              style={{ paddingLeft: SPACING.md, borderLeftWidth: 2, borderLeftColor: colors.border }}
            >
              <SortTestGroupChecks check={item} fieldDefinitions={fieldDefinitions} />
            </View>
          );
        }
        const { field, predicate } = describeConditionPlainly(item.condition, fieldDefinitions, t);
        const conditionText = `${field} ${predicate}`;
        const valueText = t("rules.sortTest.cardValue", {
          value: sortTestCardValueText(item.cardValue) ?? t("rules.sortTest.noValue"),
        });
        const outcome = item.passed ? t("rules.sortTest.matched") : t("rules.sortTest.notMatched");
        return (
          <View
            key={item.condition.id ?? index}
            accessible
            accessibilityLabel={[outcome, conditionText, valueText].join(". ")}
            style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}
          >
            <Icon
              name={item.passed ? "success" : "close"}
              size={SORT_TEST_CHECK_ICON_SIZE}
              color={item.passed ? colors.successForeground : colors.destructive}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText size="sm">{conditionText}</AppText>
              <AppText size="xs" tone="secondary">
                {valueText}
              </AppText>
            </View>
          </View>
        );
      })}
    </View>
  );
}
