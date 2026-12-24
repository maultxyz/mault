import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  PricingInputSelect,
  PricingRuleNumberField,
  PricingRuleStep,
} from "@/features/business/components/pricing-rule-fields";
import {
  PRICING_RULE_ADJUST_DIRECTIONS,
  PRICING_RULE_ADJUST_UNITS,
  PRICING_RULE_FALLBACK_SLOTS,
} from "@/lib/constants/business";
import type { PricingRuleFormSectionProps } from "@/lib/interfaces/business";
import type { PricingInput } from "@magic-vault/shared";
import { useId } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

function withFallback(fallbacks: PricingInput[], slot: number, value: PricingInput | null): PricingInput[] {
  const slots = Array.from(
    { length: PRICING_RULE_FALLBACK_SLOTS },
    (_, index): PricingInput | null => fallbacks[index] ?? null,
  );
  slots[slot] = value;
  return slots.filter((input): input is PricingInput => input != null);
}

export function PricingRulePriceStep({ control, currency, stepNumber }: PricingRuleFormSectionProps) {
  const { t } = useTranslation("business");
  const id = useId();
  const startFrom = useWatch({ control, name: "startFrom" });
  const adjustDirection = useWatch({ control, name: "adjustDirection" });
  const adjustUnit = useWatch({ control, name: "adjustUnit" });
  const fallbackInputs = useWatch({ control, name: "fallbackInputs" });

  return (
    <PricingRuleStep
      number={stepNumber}
      title={t("pricingRules.editor.price.title")}
      stageTitle={t("pricingWorkspace.stages.price")}
      description={t("pricingRules.editor.price.description")}
    >
      <Controller
        control={control}
        name="startFrom"
        render={({ field }) => (
          <Field className="max-w-md" data-tour="pricing-rule-start">
            <FieldLabel htmlFor={`${id}-start`}>{t("pricingRules.editor.price.startFrom")}</FieldLabel>
            <PricingInputSelect
              id={`${id}-start`}
              value={field.value}
              onChange={(value) => {
                if (value) field.onChange(value);
              }}
              currency={currency}
              aria-describedby={`${id}-start-hint`}
            />
            <FieldDescription id={`${id}-start-hint`}>
              {t(`pricingRules.inputHelp.${startFrom}`)}
            </FieldDescription>
          </Field>
        )}
      />
      <div className="flex flex-col gap-3" data-tour="pricing-rule-adjust">
        <Controller
          control={control}
          name="adjustDirection"
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("pricingRules.editor.price.adjust")}
              items={PRICING_RULE_ADJUST_DIRECTIONS.map((direction) => ({
                key: direction,
                label: t(`pricingRules.editor.price.directions.${direction}`),
              }))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {adjustDirection !== "none" && (
          <div className="flex flex-wrap items-end gap-4">
            <PricingRuleNumberField
              control={control}
              name="adjustValue"
              label={t(`pricingRules.editor.price.amountLabels.${adjustDirection}`)}
              step={adjustUnit === "percent" ? 1 : 0.01}
            />
            <Controller
              control={control}
              name="adjustUnit"
              render={({ field }) => (
                <ResponsiveSegmented
                  label={t("pricingRules.editor.price.unit")}
                  items={PRICING_RULE_ADJUST_UNITS.map((unit) => ({
                    key: unit,
                    label: t(`pricingRules.editor.price.units.${unit}`, { currency }),
                  }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2" data-tour="pricing-rule-backups">
        <p className="text-sm font-medium">{t("pricingRules.editor.price.fallbacksTitle")}</p>
        <p className="text-xs text-foreground/70">{t("pricingRules.editor.price.fallbacksHint")}</p>
        <Controller
          control={control}
          name="fallbackInputs"
          render={({ field }) => (
            <div className="flex flex-wrap gap-4">
              {Array.from({ length: PRICING_RULE_FALLBACK_SLOTS }, (_, slot) => {
                if (slot > field.value.length) return null;
                const slotId = `${id}-fallback-${slot}`;
                return (
                  <Field key={slot} className="w-64 max-w-full">
                    <FieldLabel htmlFor={slotId}>
                      {t(`pricingRules.editor.price.fallbackSlots.${slot}`)}
                    </FieldLabel>
                    <PricingInputSelect
                      id={slotId}
                      value={field.value[slot] ?? null}
                      onChange={(value) => field.onChange(withFallback(field.value, slot, value))}
                      currency={currency}
                      noneLabel={t("pricingRules.editor.price.noFallback")}
                      excluded={[startFrom, ...fallbackInputs]}
                    />
                  </Field>
                );
              })}
            </div>
          )}
        />
      </div>
    </PricingRuleStep>
  );
}
