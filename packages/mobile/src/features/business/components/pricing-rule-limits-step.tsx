import { PRICE_LABEL_ROUNDING_MODES } from "@magic-vault/shared";
import { Controller, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { PricingInputField } from "@/features/business/components/pricing-input-field";
import { PricingRuleNumberField } from "@/features/business/components/pricing-rule-number-field";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { PRICING_RULE_COST_FLOOR_OPTION } from "@/lib/constants/business";
import type { PricingRuleStepProps } from "@/lib/interfaces/business";

export function PricingRuleLimitsStep({ control, currency, stepNumber }: PricingRuleStepProps) {
  const { t } = useTranslation();
  const { field: marginField } = useController({ control, name: "minMarginOverCostPercent" });
  const noLimit = t("business.pricingRules.editor.noLimit");

  return (
    <SettingsSection
      title={`${stepNumber}. ${t("business.pricingRules.editor.limits.title")}`}
      description={t("business.pricingRules.editor.limits.description")}
    >
      <Controller
        control={control}
        name="floorInput"
        render={({ field }) => (
          <PricingInputField
            label={t("business.pricingRules.editor.limits.floorInput")}
            hint={t("business.pricingRules.editor.limits.floorInputHint")}
            noneLabel={t("business.pricingRules.editor.limits.noFloor")}
            value={field.value}
            currency={currency}
            onChange={(nextFloorInput) => {
              field.onChange(nextFloorInput);
              if (nextFloorInput === null && marginField.value === 0) marginField.onChange(null);
            }}
            extraOption={{
              option: {
                value: PRICING_RULE_COST_FLOOR_OPTION,
                label: t("business.pricingRules.editor.limits.floorCost"),
                description: t("business.pricingRules.editor.limits.floorCostHint"),
              },
              isSelected: marginField.value != null,
              onSelect: () => {
                field.onChange(null);
                if (marginField.value == null) marginField.onChange(0);
              },
            }}
          />
        )}
      />
      <PricingRuleNumberField
        control={control}
        name="minPrice"
        label={t("business.pricingRules.editor.limits.minPrice", { currency })}
        placeholder={noLimit}
      />
      <PricingRuleNumberField
        control={control}
        name="maxPrice"
        label={t("business.pricingRules.editor.limits.maxPrice", { currency })}
        placeholder={noLimit}
      />
      <PricingRuleNumberField
        control={control}
        name="minMarginOverCostPercent"
        label={t("business.pricingRules.editor.limits.margin")}
        placeholder={noLimit}
      />
      <AppText size="xs" tone="secondary">
        {t("business.pricingRules.editor.limits.marginHint")}
      </AppText>
      <Controller
        control={control}
        name="rounding"
        render={({ field }) => (
          <OptionPickerField
            label={t("business.pricingRules.editor.limits.rounding")}
            placeholder={t("business.pricingRules.roundingOptions.none")}
            options={PRICE_LABEL_ROUNDING_MODES.map((rounding) => ({
              value: rounding,
              label: t(`business.pricingRules.roundingOptions.${rounding}`),
            }))}
            selected={[field.value]}
            onSelect={field.onChange}
          />
        )}
      />
    </SettingsSection>
  );
}
