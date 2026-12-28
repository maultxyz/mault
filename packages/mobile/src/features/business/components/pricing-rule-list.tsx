import { FALLBACK_PRICING_RULE_ID, movedRule, PRICING_RULES_MAX } from "@magic-vault/shared";
import { router } from "expo-router";
import { useState } from "react";
import { useController, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { usePricingRuleDescription } from "@/features/business/api/use-pricing-rule-description";
import { PricingRuleListRow } from "@/features/business/components/pricing-rule-list-row";
import { pricingRuleSummaryText } from "@/features/business/lib/pricing-rule-summary";
import { PRICING_RULE_NEW_ID, PRICING_RULE_ROUTE } from "@/lib/constants/business";
import type { PricingRuleListProps } from "@/lib/interfaces/business";

const openRule = (ruleId: string) => router.push({ pathname: PRICING_RULE_ROUTE, params: { ruleId } });

export function PricingRuleList({ control, disabled, hasUnsavedChanges }: PricingRuleListProps) {
  const { t } = useTranslation();
  const { field } = useController({ control, name: "sell.rules" });
  const fallbackRule = useWatch({ control, name: "sell.fallbackRule" });
  const describe = usePricingRuleDescription();
  const [actionsRuleId, setActionsRuleId] = useState<string | null>(null);
  const rules = field.value;
  const canOpen = !disabled && !hasUnsavedChanges;
  const actionsIndex = rules.findIndex((rule) => rule.id === actionsRuleId);
  const actionsRule = rules[actionsIndex];

  const move = (offset: 1 | -1) => {
    if (!actionsRule) return;
    setActionsRuleId(null);
    field.onChange(movedRule(rules, actionsRule.id, offset));
    AccessibilityInfo.announceForAccessibility(
      t("business.pricingRules.moved", { name: actionsRule.name, position: actionsIndex + offset + 1 }),
    );
  };

  return (
    <>
      <ListGroup>
        {rules.map((rule, index) => (
          <PricingRuleListRow
            key={rule.id}
            rule={rule}
            position={index + 1}
            disabled={disabled}
            canOpen={canOpen}
            onOpen={() => openRule(rule.id)}
            onToggle={() =>
              field.onChange(
                rules.map((entry) => (entry.id === rule.id ? { ...entry, isEnabled: !entry.isEnabled } : entry)),
              )
            }
            onShowActions={() => setActionsRuleId(rule.id)}
          />
        ))}
        <ListRow
          title={`${rules.length + 1}. ${t("business.pricingRules.everythingElse")}`}
          subtitle={[t("business.pricingRules.alwaysLast"), pricingRuleSummaryText(describe(fallbackRule))].join("\n")}
          subtitleNumberOfLines={canOpen ? 3 : 5}
          onPress={canOpen ? () => openRule(FALLBACK_PRICING_RULE_ID) : undefined}
        />
      </ListGroup>
      <Button
        label={t("business.pricingRules.add")}
        icon="plus"
        variant="secondary"
        disabled={!canOpen || rules.length >= PRICING_RULES_MAX}
        onPress={() => openRule(PRICING_RULE_NEW_ID)}
      />
      {!disabled && hasUnsavedChanges ? (
        <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
          {t("business.pricingRules.openAfterSave")}
        </AppText>
      ) : rules.length === 0 ? (
        <AppText size="xs" tone="secondary">
          {t("business.pricingRules.addHint")}
        </AppText>
      ) : null}
      <OptionSheet
        visible={!!actionsRule}
        title={actionsRule?.name ?? ""}
        selected={[]}
        options={[
          ...(actionsIndex > 0 ? [{ value: "up", label: t("business.pricingRules.moveUpAction") }] : []),
          ...(actionsIndex < rules.length - 1 ? [{ value: "down", label: t("business.pricingRules.moveDownAction") }] : []),
        ]}
        emptyMessage={t("business.pricingRules.onlyRule")}
        onSelect={(value) => move(value === "up" ? -1 : 1)}
        onClose={() => setActionsRuleId(null)}
      />
    </>
  );
}
