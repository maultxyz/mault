import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { PricingRuleNumberFieldProps } from "@/lib/interfaces/business";

export function PricingRuleNumberField({
  control,
  name,
  label,
  placeholder,
  allowsNegative = false,
}: PricingRuleNumberFieldProps) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <DecimalTextField
          label={label}
          placeholder={placeholder}
          allowsNegative={allowsNegative}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={translateFormErrorMessage(t, fieldState.error?.message)}
        />
      )}
    />
  );
}
