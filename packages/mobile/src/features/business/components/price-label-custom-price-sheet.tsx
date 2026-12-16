import { zodResolver } from "@hookform/resolvers/zod";
import {
  priceLabelCustomPriceFormSchema,
  type PriceLabelCustomPriceFormValues,
} from "@magic-vault/shared";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { Sheet } from "@/components/ui/sheet";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { SPACING } from "@/lib/constants/theme";
import type { PriceLabelCustomPriceSheetProps } from "@/lib/interfaces/price-labels";

export function PriceLabelCustomPriceSheet({
  item,
  currency,
  formatLabelPrice,
  onSave,
  onClose,
}: PriceLabelCustomPriceSheetProps) {
  const { t } = useTranslation();
  const form = useForm<PriceLabelCustomPriceFormValues>({
    resolver: zodResolver(priceLabelCustomPriceFormSchema),
    defaultValues: { customPrice: null },
  });
  const { reset } = form;
  useEffect(() => {
    if (item) reset({ customPrice: item.hasCustomPrice ? item.labelPrice : null });
  }, [item, reset]);

  const sellPrice = item?.card.sellPrice ?? null;
  const save = form.handleSubmit((values) => {
    if (!item) return;
    onSave(item.card.scanId, values.customPrice);
  });

  return (
    <Sheet
      visible={!!item}
      onClose={onClose}
      title={item ? t("business.priceLabels.customPrice.title", { name: item.card.name }) : ""}
      description={t("business.priceLabels.customPrice.description")}
      footer={
        <View style={{ gap: SPACING.sm }}>
          <Button size="lg" label={t("common.save")} onPress={() => void save()} />
          {item?.hasCustomPrice ? (
            <Button
              size="lg"
              variant="secondary"
              label={t("business.priceLabels.customPrice.useSellPrice")}
              onPress={() => onSave(item.card.scanId, null)}
            />
          ) : null}
        </View>
      }
    >
      <View style={{ gap: SPACING.sm }}>
        <Controller
          control={form.control}
          name="customPrice"
          render={({ field, fieldState }) => (
            <DecimalTextField
              label={t("business.priceLabels.customPrice.label", { currency })}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              onSubmitEditing={() => void save()}
              placeholder={sellPrice === null ? undefined : String(sellPrice)}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="xs" tone="secondary">
          {sellPrice === null
            ? t("business.priceLabels.customPrice.noSellPrice")
            : t("business.priceLabels.customPrice.sellPrice", { price: formatLabelPrice(sellPrice) })}
        </AppText>
      </View>
    </Sheet>
  );
}
