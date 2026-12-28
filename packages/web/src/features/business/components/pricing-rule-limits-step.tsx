import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PricingInputSelect,
  PricingRuleNumberField,
  PricingRuleStep,
} from "@/features/business/components/pricing-rule-fields";
import type { PricingRuleFormSectionProps } from "@/lib/interfaces/business";
import { PRICE_LABEL_ROUNDING_MODES } from "@magic-vault/shared";
import { useId } from "react";
import { Controller, useController } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingRuleLimitsStep({ control, currency, stepNumber }: PricingRuleFormSectionProps) {
  const { t } = useTranslation("business");
  const id = useId();
  const { field: marginField } = useController({ control, name: "minMarginOverCostPercent" });

  return (
    <PricingRuleStep
      number={stepNumber}
      title={t("pricingRules.editor.limits.title")}
      stageTitle={t("pricingWorkspace.stages.limits")}
      description={t("pricingRules.editor.limits.description")}
    >
      <Controller
        control={control}
        name="floorInput"
        render={({ field }) => (
          <Field className="max-w-md" data-tour="pricing-rule-floor">
            <FieldLabel htmlFor={`${id}-floor`}>{t("pricingRules.editor.limits.floorInput")}</FieldLabel>
            <PricingInputSelect
              id={`${id}-floor`}
              value={field.value}
              onChange={(nextFloorInput) => {
                field.onChange(nextFloorInput);
                if (nextFloorInput === null && marginField.value === 0) marginField.onChange(null);
              }}
              currency={currency}
              noneLabel={t("pricingRules.editor.limits.noFloor")}
              extraOption={{
                label: t("pricingRules.editor.limits.floorCost"),
                help: t("pricingRules.editor.limits.floorCostHint"),
                isSelected: marginField.value != null,
                onSelect: () => {
                  field.onChange(null);
                  if (marginField.value == null) marginField.onChange(0);
                },
              }}
              aria-describedby={`${id}-floor-hint`}
            />
            <FieldDescription id={`${id}-floor-hint`}>
              {t("pricingRules.editor.limits.floorInputHint")}
            </FieldDescription>
          </Field>
        )}
      />
      <div className="flex flex-wrap gap-4" data-tour="pricing-rule-bounds">
        <PricingRuleNumberField
          control={control}
          name="minPrice"
          label={t("pricingRules.editor.limits.minPrice", { currency })}
          step={0.01}
          placeholder={t("pricingRules.editor.noLimit")}
        />
        <PricingRuleNumberField
          control={control}
          name="maxPrice"
          label={t("pricingRules.editor.limits.maxPrice", { currency })}
          step={0.01}
          placeholder={t("pricingRules.editor.noLimit")}
        />
        <PricingRuleNumberField
          control={control}
          name="minMarginOverCostPercent"
          label={t("pricingRules.editor.limits.margin")}
          step={1}
          placeholder={t("pricingRules.editor.noLimit")}
        />
      </div>
      <p className="text-xs text-foreground/70">{t("pricingRules.editor.limits.marginHint")}</p>
      <Controller
        control={control}
        name="rounding"
        render={({ field }) => (
          <Field className="w-64 max-w-full" data-tour="pricing-rule-rounding">
            <FieldLabel htmlFor={`${id}-rounding`}>{t("pricingRules.editor.limits.rounding")}</FieldLabel>
            <Select
              value={field.value}
              onValueChange={(value) => {
                const rounding = PRICE_LABEL_ROUNDING_MODES.find((mode) => mode === value);
                if (rounding) field.onChange(rounding);
              }}
            >
              <SelectTrigger id={`${id}-rounding`} className="w-full">
                <SelectValue>{t(`pricingRules.roundingOptions.${field.value}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PRICE_LABEL_ROUNDING_MODES.map((rounding) => (
                  <SelectItem key={rounding} value={rounding}>
                    {t(`pricingRules.roundingOptions.${rounding}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />
    </PricingRuleStep>
  );
}
