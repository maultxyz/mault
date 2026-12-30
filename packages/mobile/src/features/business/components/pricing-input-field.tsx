import { PRICING_INPUTS, pricingInputsForCurrency } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { useFeatureFlagLookup } from "@/hooks/use-feature-flag-lookup";
import { PRICING_RULE_NO_INPUT_OPTION } from "@/lib/constants/business";
import type { PricingInputFieldProps } from "@/lib/interfaces/business";

export function PricingInputField({
  label,
  value,
  onChange,
  currency,
  noneLabel,
  hint,
  excluded = [],
  extraOption,
}: PricingInputFieldProps) {
  const { t } = useTranslation();
  const isFeatureEnabled = useFeatureFlagLookup();
  const available = pricingInputsForCurrency(currency, isFeatureEnabled).filter(
    (input) => input === value || !excluded.includes(input),
  );
  const options = [
    ...(noneLabel ? [{ value: PRICING_RULE_NO_INPUT_OPTION, label: noneLabel }] : []),
    ...(extraOption ? [extraOption.option] : []),
    ...available.map((input) => ({
      value: input,
      label: t(`business.pricingRules.inputs.${input}`),
      description: t(`business.pricingRules.inputHelp.${input}`),
    })),
  ];
  const selected =
    value ?? (extraOption?.isSelected ? extraOption.option.value : PRICING_RULE_NO_INPUT_OPTION);
  return (
    <OptionPickerField
      label={label}
      options={options}
      selected={[selected]}
      placeholder={noneLabel ?? ""}
      hint={hint}
      onSelect={(next) => {
        if (extraOption && next === extraOption.option.value) {
          extraOption.onSelect();
          return;
        }
        onChange(PRICING_INPUTS.find((input) => input === next) ?? null);
      }}
    />
  );
}
