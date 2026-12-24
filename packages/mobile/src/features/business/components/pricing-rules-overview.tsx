import { router } from "expo-router";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { hasRulesChangedSinceReprice } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { usePricingRuleDescription } from "@/features/business/api/use-pricing-rule-description";
import { PricingRuleList } from "@/features/business/components/pricing-rule-list";
import { pricingRuleSummaryText } from "@/features/business/lib/pricing-rule-summary";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { REPRICE_ROUTE } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { PricingRulesOverviewProps } from "@/lib/interfaces/business";

export function PricingRulesOverview({
  control,
  disabled,
  savedSell,
  hasUnsavedChanges,
}: PricingRulesOverviewProps) {
  const { t } = useTranslation();
  const rules = useWatch({ control, name: "sell.rules" });
  const fallbackRule = useWatch({ control, name: "sell.fallbackRule" });
  const describe = usePricingRuleDescription();
  const { isEnabled: canEditRules } = useMobilePricing();
  const rulesChanged =
    hasRulesChangedSinceReprice(savedSell.rulesUpdatedAt, savedSell.lastRepricedAt);

  return (
    <SettingsSection title={t("business.pricingRules.heading")} description={t("business.pricingRules.description")}>
      {rulesChanged && !hasUnsavedChanges ? (
        <Callout tone="warning" title={t("business.pricingRules.changedSinceReprice")} />
      ) : null}
      {canEditRules ? (
        <PricingRuleList control={control} disabled={disabled} hasUnsavedChanges={hasUnsavedChanges} />
      ) : (
        <>
          <Callout tone="info" title={t("business.pricingRules.editOnDesktop")} />
          <ListGroup>
            {rules.map((rule, index) => (
              <ListRow
                key={rule.id}
                title={`${index + 1}. ${rule.name}`}
                subtitle={pricingRuleSummaryText(describe(rule))}
                subtitleNumberOfLines={4}
                value={rule.isEnabled ? undefined : t("business.pricingRules.off")}
              />
            ))}
            <ListRow
              title={`${rules.length + 1}. ${t("business.pricingRules.everythingElse")}`}
              subtitle={pricingRuleSummaryText(describe(fallbackRule))}
              subtitleNumberOfLines={4}
              value={t("business.pricingRules.alwaysLast")}
            />
          </ListGroup>
        </>
      )}
      <Surface style={{ gap: SPACING.xs }}>
        <Controller
          control={control}
          name="sell.autoRepriceAfterPriceSync"
          render={({ field }) => (
            <SwitchRow
              title={t("business.pricingRules.autoReprice")}
              description={t("business.pricingRules.autoRepriceHint")}
              value={field.value}
              disabled={disabled}
              onValueChange={field.onChange}
            />
          )}
        />
      </Surface>
      {!disabled ? (
        <View style={{ gap: SPACING.xs }}>
          <Button
            label={t("business.pricingRules.reprice")}
            disabled={hasUnsavedChanges}
            onPress={() => router.push(REPRICE_ROUTE)}
          />
          {hasUnsavedChanges ? (
            <AppText size="xs" tone="secondary">
              {t("business.pricingRules.saveFirst")}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </SettingsSection>
  );
}
