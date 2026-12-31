import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NumberInput } from "@/features/business/components/number-input";
import { PricingPanelStage } from "@/features/business/components/pricing-panel";
import { PricingRuleStepLayoutContext } from "@/features/business/lib/pricing-rule-step-layout";
import { PRICING_RULE_EXTRA_OPTION, PRICING_RULE_NONE_OPTION } from "@/lib/constants/business";
import type {
  PricingInputSelectProps,
  PricingRuleNumberFieldProps,
  PricingRuleStepProps,
} from "@/lib/interfaces/business";
import { pricingInputsForCurrency, PRICING_INPUTS } from "@magic-vault/shared";
import { useFeatureFlagLookup } from "@/features/feature-flags/api/use-feature-flag-lookup";
import { useContext, useId } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PricingRuleStep({
  number,
  title,
  stageTitle,
  description,
  dataTour,
  children,
}: PricingRuleStepProps) {
  const headingId = useId();
  const layout = useContext(PricingRuleStepLayoutContext);
  if (layout === "stages") return <PricingPanelStage heading={stageTitle}>{children}</PricingPanelStage>;
  return (
    <section aria-labelledby={headingId} data-tour={dataTour} className="flex flex-col gap-4 rounded-card border bg-card p-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular-nums"
        >
          {number}
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 id={headingId} className="text-base font-semibold">
            {title}
          </h2>
          <p className="text-sm text-foreground/70">{description}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 md:pl-10">{children}</div>
    </section>
  );
}

export function PricingRuleNumberField({
  control,
  name,
  label,
  step,
  placeholder,
  allowsNegative = false,
}: PricingRuleNumberFieldProps) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field className="w-44 max-w-full" data-invalid={fieldState.invalid || undefined}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <NumberInput
            id={id}
            step={step}
            min={allowsNegative ? undefined : 0}
            placeholder={placeholder}
            className="tabular-nums"
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={typeof field.value === "number" ? field.value : null}
            onChange={(next) => field.onChange(Number.isNaN(next) ? null : next)}
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

export function PricingInputSelect({
  id,
  value,
  onChange,
  currency,
  noneLabel,
  excluded = [],
  extraOption,
  "aria-describedby": describedBy,
}: PricingInputSelectProps) {
  const { t } = useTranslation("business");
  const isFeatureEnabled = useFeatureFlagLookup();
  const available = pricingInputsForCurrency(currency, isFeatureEnabled).filter(
    (input) => input === value || !excluded.includes(input),
  );
  const showsExtraOption = !value && extraOption?.isSelected;
  return (
    <Select
      value={showsExtraOption ? PRICING_RULE_EXTRA_OPTION : (value ?? PRICING_RULE_NONE_OPTION)}
      onValueChange={(next) => {
        if (next === PRICING_RULE_EXTRA_OPTION) {
          extraOption?.onSelect();
          return;
        }
        onChange(PRICING_INPUTS.find((input) => input === next) ?? null);
      }}
    >
      <SelectTrigger id={id} className="w-full" aria-describedby={describedBy}>
        <SelectValue>
          {value ? t(`pricingRules.inputs.${value}`) : showsExtraOption ? extraOption?.label : noneLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {noneLabel && <SelectItem value={PRICING_RULE_NONE_OPTION}>{noneLabel}</SelectItem>}
        {extraOption && (
          <SelectItem value={PRICING_RULE_EXTRA_OPTION}>
            <span className="flex flex-col">
              <span>{extraOption.label}</span>
              <span className="text-xs text-foreground/70">{extraOption.help}</span>
            </span>
          </SelectItem>
        )}
        {available.map((input) => (
          <SelectItem key={input} value={input}>
            <span className="flex flex-col">
              <span>{t(`pricingRules.inputs.${input}`)}</span>
              <span className="text-xs text-foreground/70">{t(`pricingRules.inputHelp.${input}`)}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
