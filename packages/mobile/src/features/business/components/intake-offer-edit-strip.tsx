import { zodResolver } from "@hookform/resolvers/zod";
import { intakeOfferSchema, MISSING_PRICE_TEXT, type IntakeOfferFormValues } from "@magic-vault/shared";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { usePricing } from "@/hooks/use-pricing";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { IntakeOfferEditStripProps } from "@/lib/interfaces/business";

export function IntakeOfferEditStrip({ card, buylistOffer, onCancel, onSave }: IntakeOfferEditStripProps) {
  const { t } = useTranslation();
  const { format } = usePricing();
  const form = useForm<IntakeOfferFormValues>({
    resolver: zodResolver(intakeOfferSchema),
    defaultValues: { offer: card.offer ?? 0 },
  });
  const submit = form.handleSubmit((values) => onSave(values.offer));

  return (
    <View style={{ gap: SPACING.sm, paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.md }}>
      <Controller
        control={form.control}
        name="offer"
        render={({ field, fieldState }) => (
          <DecimalTextField
            label={t("business.intake.offerFor", { name: card.card.name })}
            value={field.value}
            onChange={(value) => field.onChange(value ?? Number.NaN)}
            onBlur={field.onBlur}
            autoFocus
            onSubmitEditing={() => void submit()}
            error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
          />
        )}
      />
      <AppText size="xs" tone="secondary">
        {t("business.intake.buylistPrice", { price: buylistOffer != null ? format(buylistOffer) : MISSING_PRICE_TEXT })}
      </AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        <Button size="sm" label={t("business.intake.saveOffer")} onPress={() => void submit()} />
        {card.hasManualOffer ? (
          <Button size="sm" variant="secondary" label={t("business.intake.useBuylist")} onPress={() => onSave(null)} />
        ) : null}
        <Button size="sm" variant="ghost" label={t("common.cancel")} onPress={onCancel} />
      </View>
    </View>
  );
}
