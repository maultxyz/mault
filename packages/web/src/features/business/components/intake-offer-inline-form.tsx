import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { NumberInput } from "@/features/business/components/number-input";
import { usePriceSource } from "@/hooks/use-price-source";
import type { IntakeOfferInlineFormProps } from "@/lib/interfaces/business";
import {
  intakeOfferSchema,
  MISSING_PRICE_TEXT,
  type IntakeOfferFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function IntakeOfferInlineForm({
  card,
  buylistOffer,
  onCancel,
  onSave,
}: IntakeOfferInlineFormProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const form = useForm<IntakeOfferFormValues>({
    resolver: zodResolver(intakeOfferSchema),
    defaultValues: { offer: card.offer ?? 0 },
  });
  const inputId = `intake-inline-offer-${card.scanId}`;

  return (
    <form
      className="flex flex-col gap-2 rounded-lg bg-foreground/6 p-3"
      onSubmit={form.handleSubmit((values) => onSave(values.offer))}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <Controller
        control={form.control}
        name="offer"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={inputId}>
              {t("offerEditor.title", { name: card.card.name })}
            </FieldLabel>
            <NumberInput
              id={inputId}
              autoFocus
              inputMode="decimal"
              min={0}
              step={0.01}
              value={field.value}
              onChange={field.onChange}
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>
              {t("offerEditor.buylistPrice", {
                price: buylistOffer != null ? format(buylistOffer) : MISSING_PRICE_TEXT,
              })}
            </FieldDescription>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <div className="flex flex-wrap gap-1.5">
        <Button type="submit">{t("offerEditor.save")}</Button>
        {card.hasManualOffer && (
          <Button type="button" variant="outline" onClick={() => onSave(null)}>
            {t("offerEditor.useBuylist")}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("actions.cancel")}
        </Button>
      </div>
    </form>
  );
}
