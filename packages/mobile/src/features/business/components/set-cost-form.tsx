import { zodResolver } from "@hookform/resolvers/zod";
import {
  CARD_COST_FORM_DEFAULT_VALUES,
  CARD_COST_MODES,
  cardCostFormSchema,
  type CardCostFormValues,
  type CardCostRequest,
  DEFAULT_PRICE_SOURCE,
  PRICE_SOURCE_FIELDS,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { setCardCost } from "@/features/business/api/card-cost";
import { useSetPrices } from "@/features/business/api/use-set-prices";
import { SetPricesFormError } from "@/features/business/components/set-prices-form-error";
import { useActiveOrgId } from "@/hooks/use-org";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { SetPricesFormProps } from "@/lib/interfaces/business";

export function SetCostForm({ scanIds, header, onDone }: SetPricesFormProps) {
  const { t } = useTranslation();
  const count = scanIds.length;
  const { data: access } = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const { currency } = PRICE_SOURCE_FIELDS[access?.priceSource ?? DEFAULT_PRICE_SOURCE];
  const form = useForm<CardCostFormValues>({
    resolver: zodResolver(cardCostFormSchema),
    defaultValues: CARD_COST_FORM_DEFAULT_VALUES,
  });
  const mode = useWatch({ control: form.control, name: "mode" });
  const save = useSetPrices<CardCostRequest>({
    setPrices: setCardCost,
    successMessage: (updated) => t("business.setPrices.cost.applied", { count: updated }),
    onDone,
  });
  const submit = form.handleSubmit((values) => save.mutate({ scanIds, ...values }));
  return (
    <PinnedActionsLayout
      actions={
        <Button
          size="lg"
          label={t("business.setPrices.cost.apply", { count })}
          loading={save.isPending}
          onPress={() => void submit()}
        />
      }
    >
      {header}
      <SetPricesFormError error={save.error} />
      <Controller
        control={form.control}
        name="mode"
        render={({ field }) => (
          <SegmentedControl
            options={CARD_COST_MODES.map((value) => ({
              value,
              label: t(`business.setPrices.cost.modes.${value}`),
            }))}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <AppText size="sm" tone="secondary">
        {t(`business.setPrices.cost.modeHints.${mode}`)}
      </AppText>
      <Controller
        control={form.control}
        name="amount"
        render={({ field, fieldState }) => (
          <DecimalTextField
            label={`${t(`business.setPrices.cost.amountLabels.${mode}`)} (${currency})`}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <AppText size="xs" tone="secondary">
        {t("business.setPrices.cost.intakeNote")}
      </AppText>
    </PinnedActionsLayout>
  );
}
