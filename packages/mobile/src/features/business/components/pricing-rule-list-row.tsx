import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { IconButton } from "@/components/ui/icon-button";
import { ListRow } from "@/components/ui/list-row";
import { SwitchControl } from "@/components/ui/switch-control";
import { usePricingRuleDescription } from "@/features/business/api/use-pricing-rule-description";
import { pricingRuleSummaryText } from "@/features/business/lib/pricing-rule-summary";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { PricingRuleListRowProps } from "@/lib/interfaces/business";

export function PricingRuleListRow({
  rule,
  position,
  disabled,
  canOpen,
  onOpen,
  onToggle,
  onShowActions,
}: PricingRuleListRowProps) {
  const { t } = useTranslation();
  const describe = usePricingRuleDescription();
  return (
    <ListRow
      title={`${position}. ${rule.name}`}
      subtitle={[rule.isEnabled ? null : t("business.pricingRules.off"), pricingRuleSummaryText(describe(rule))]
        .filter(Boolean)
        .join("\n")}
      subtitleNumberOfLines={canOpen ? 2 : 5}
      accessibilityHint={canOpen ? t("business.pricingRules.edit", { name: rule.name }) : undefined}
      onPress={canOpen ? onOpen : undefined}
      rightIsInteractive
      right={
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <Pressable
            accessibilityRole="switch"
            accessibilityLabel={t("business.pricingRules.enable", { name: rule.name })}
            accessibilityState={{ checked: rule.isEnabled, disabled }}
            disabled={disabled}
            onPress={onToggle}
            style={{ minHeight: MIN_TOUCH_TARGET, justifyContent: "center" }}
          >
            <SwitchControl value={rule.isEnabled} />
          </Pressable>
          <IconButton
            icon="more"
            variant="plain"
            accessibilityLabel={t("business.pricingRules.actions", { name: rule.name })}
            disabled={disabled}
            onPress={onShowActions}
          />
        </View>
      }
    />
  );
}
