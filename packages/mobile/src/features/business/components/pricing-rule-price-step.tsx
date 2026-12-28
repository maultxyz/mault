import {
  PRICING_RULE_ADJUST_DIRECTIONS,
  PRICING_RULE_ADJUST_UNITS,
  PRICING_RULE_FALLBACK_SLOTS,
  pricingRuleFallbacksWith,
} from "@magic-vault/shared";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { LabelledControl } from "@/features/business/components/labelled-control";
import { PricingInputField } from "@/features/business/components/pricing-input-field";
import { PricingRuleNumberField } from "@/features/business/components/pricing-rule-number-field";
import { SettingsSection } from "@/features/settings/components/settings-section";
import type { PricingRuleStepProps } from "@/lib/interfaces/business";

export function PricingRulePriceStep({ control, currency, stepNumber }: PricingRuleStepProps) {
  const { t } = useTranslation();
  const startFrom = useWatch({ control, name: "startFrom" });
  const adjustDirection = useWatch({ control, name: "adjustDirection" });

  return (
    <SettingsSection
      title={`${stepNumber}. ${t("business.pricingRules.editor.price.title")}`}
      description={t("business.pricingRules.editor.price.description")}
    >
      <Controller
        control={control}
        name="startFrom"
        render={({ field }) => (
          <PricingInputField
            label={t("business.pricingRules.editor.price.startFrom")}
            hint={t(`business.pricingRules.inputHelp.${field.value}`)}
            value={field.value}
            currency={currency}
            onChange={(value) => {
              if (value) field.onChange(value);
            }}
          />
        )}
      />
      <Controller
        control={control}
        name="adjustDirection"
        render={({ field }) => (
          <LabelledControl label={t("business.pricingRules.editor.price.adjust")}>
            <ListGroup>
              {PRICING_RULE_ADJUST_DIRECTIONS.map((direction) => (
                <ListRow
                  key={direction}
                  title={t(`business.pricingRules.editor.price.directions.${direction}`)}
                  selected={field.value === direction}
                  onPress={() => field.onChange(direction)}
                />
              ))}
            </ListGroup>
          </LabelledControl>
        )}
      />
      {adjustDirection !== "none" ? (
        <>
          <PricingRuleNumberField
            control={control}
            name="adjustValue"
            label={t(`business.pricingRules.editor.price.amountLabels.${adjustDirection}`)}
          />
          <Controller
            control={control}
            name="adjustUnit"
            render={({ field }) => (
              <LabelledControl label={t("business.pricingRules.editor.price.unit")}>
                <SegmentedControl
                  options={PRICING_RULE_ADJUST_UNITS.map((unit) => ({
                    value: unit,
                    label: t(`business.pricingRules.editor.price.units.${unit}`, { currency }),
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              </LabelledControl>
            )}
          />
        </>
      ) : null}
      <AppText size="sm" weight="medium" accessibilityRole="header">
        {t("business.pricingRules.editor.price.fallbacksTitle")}
      </AppText>
      <AppText size="xs" tone="secondary">
        {t("business.pricingRules.editor.price.fallbacksHint")}
      </AppText>
      <Controller
        control={control}
        name="fallbackInputs"
        render={({ field }) => (
          <>
            {Array.from({ length: PRICING_RULE_FALLBACK_SLOTS }, (_, slot) =>
              slot > field.value.length ? null : (
                <PricingInputField
                  key={slot}
                  label={t(`business.pricingRules.editor.price.fallbackSlots.${slot}`)}
                  noneLabel={t("business.pricingRules.editor.price.noFallback")}
                  value={field.value[slot] ?? null}
                  currency={currency}
                  excluded={[startFrom, ...field.value]}
                  onChange={(value) => field.onChange(pricingRuleFallbacksWith(field.value, slot, value))}
                />
              ),
            )}
          </>
        )}
      />
    </SettingsSection>
  );
}
