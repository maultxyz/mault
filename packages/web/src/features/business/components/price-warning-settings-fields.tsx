import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { NumberInput } from "@/features/business/components/number-input";
import { usePriceSource } from "@/hooks/use-price-source";
import type { PriceWarningSettingsFieldsProps } from "@/lib/interfaces/business";
import { PRICE_SOURCE_FIELDS, PRICE_WARNING_AMOUNT_MIN, PRICE_WARNING_PERCENT_MIN } from "@magic-vault/shared";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PriceWarningSettingsFields({ control, disabled }: PriceWarningSettingsFieldsProps) {
  const { t } = useTranslation("business");
  const { source } = usePriceSource();
  const { currency } = PRICE_SOURCE_FIELDS[source];
  return (
    <div className="flex flex-col gap-4 md:gap-3">
      <Controller
        control={control}
        name="sell.priceWarnings.isEnabled"
        render={({ field }) => (
          <div className="flex items-start gap-3">
            <Switch
              id="price-warnings-enabled"
              checked={field.value}
              disabled={disabled}
              onCheckedChange={field.onChange}
              aria-describedby="price-warnings-enabled-hint"
            />
            <div className="flex flex-col gap-0.5">
              <label htmlFor="price-warnings-enabled" className="text-control font-medium">
                {t("priceWarnings.settings.enable")}
              </label>
              <p id="price-warnings-enabled-hint" className="text-xs text-foreground/70">
                {t("priceWarnings.settings.enableHint")}
              </p>
            </div>
          </div>
        )}
      />
      <div className="grid gap-3 md:grid-cols-3">
        <Controller
          control={control}
          name="sell.priceWarnings.percent"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="price-warnings-percent">{t("priceWarnings.settings.percent")}</FieldLabel>
              <NumberInput
                id="price-warnings-percent"
                min={PRICE_WARNING_PERCENT_MIN}
                step={1}
                disabled={disabled}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={(value) => field.onChange(Number.isNaN(value) ? null : value)}
                aria-invalid={fieldState.invalid}
                aria-describedby="price-warnings-limits-hint"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={control}
          name="sell.priceWarnings.amount"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="price-warnings-amount">
                {t("priceWarnings.settings.amount", { currency })}
              </FieldLabel>
              <NumberInput
                id="price-warnings-amount"
                min={PRICE_WARNING_AMOUNT_MIN}
                step={0.01}
                disabled={disabled}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={(value) => field.onChange(Number.isNaN(value) ? null : value)}
                aria-invalid={fieldState.invalid}
                aria-describedby="price-warnings-limits-hint"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={control}
          name="sell.priceWarnings.minPrice"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="price-warnings-min-price">
                {t("priceWarnings.settings.minPrice", { currency })}
              </FieldLabel>
              <NumberInput
                id="price-warnings-min-price"
                min={0}
                step={0.01}
                disabled={disabled}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value}
                onChange={field.onChange}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </div>
      <FieldDescription id="price-warnings-limits-hint">{t("priceWarnings.settings.limitsHint")}</FieldDescription>
    </div>
  );
}
