import { zodResolver } from "@hookform/resolvers/zod";
import {
  type CardSellPriceRequest,
  DEFAULT_PRICE_SOURCE,
  PRICE_SOURCE_FIELDS,
  SELL_PRICE_FORM_DEFAULT_VALUES,
  SELL_PRICE_FORM_MODES,
  sellPriceFormSchema,
  type SellPriceFormValues,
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
import { setCardSellPrice } from "@/features/business/api/card-pricing";
import { useSetPrices } from "@/features/business/api/use-set-prices";
import { SetPricesFormError } from "@/features/business/components/set-prices-form-error";
import { useActiveOrgId } from "@/hooks/use-org";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { SetPricesFormProps } from "@/lib/interfaces/business";

export function SetSellPriceForm({ scanIds, header, onDone }: SetPricesFormProps) {
  const { t } = useTranslation();
  const count = scanIds.length;
  const { data: access } = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const { currency } = PRICE_SOURCE_FIELDS[access?.priceSource ?? DEFAULT_PRICE_SOURCE];
  const form = useForm<SellPriceFormValues>({
    resolver: zodResolver(sellPriceFormSchema),
    defaultValues: SELL_PRICE_FORM_DEFAULT_VALUES,
  });
  const mode = useWatch({ control: form.control, name: "mode" });
  const save = useSetPrices<CardSellPriceRequest>({
    setPrices: setCardSellPrice,
    successMessage: (updated) => t("business.setPrices.sell.applied", { count: updated }),
    onDone,
  });
  const submit = form.handleSubmit(({ fixedPrice }) =>
    save.mutate(mode === "fixed" ? { scanIds, mode, fixedPrice } : { scanIds, mode: "default" }),
  );
  return (
    <PinnedActionsLayout
      actions={
        <Button
          size="lg"
          label={t("business.setPrices.sell.apply", { count })}
          loading={save.isPending}
          onPress={() => void submit()}
        />
      }
    >
      {header}
      <SetPricesFormError error={save.error} />
      <SegmentedControl
        options={SELL_PRICE_FORM_MODES.map((value) => ({
          value,
          label: t(`business.setPrices.sell.modes.${value}`),
        }))}
        value={mode}
        onChange={(nextMode) => {
          form.setValue("mode", nextMode, { shouldDirty: true });
          form.clearErrors();
        }}
      />
      {mode === "fixed" ? (
        <Controller
          control={form.control}
          name="fixedPrice"
          render={({ field, fieldState }) => (
            <DecimalTextField
              label={`${t("business.setPrices.sell.fixedLabel")} (${currency})`}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
      ) : (
        <AppText size="sm" tone="secondary">
          {t("business.setPrices.sell.rulesHint")}
        </AppText>
      )}
    </PinnedActionsLayout>
  );
}
