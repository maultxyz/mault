import { DEFAULT_PRICE_SOURCE, PRICE_SOURCE_FIELDS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { PriceWarningSettingsFieldsProps } from "@/lib/interfaces/business";

export function PriceWarningSettingsFields({ control, disabled, canHoldPrices }: PriceWarningSettingsFieldsProps) {
  const { t } = useTranslation();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  const { currency } = PRICE_SOURCE_FIELDS[orgSettings?.priceSource ?? DEFAULT_PRICE_SOURCE];
  const [repricesNightly, warnsAboutChanges] = useWatch({
    control,
    name: ["sell.autoRepriceAfterPriceSync", "sell.priceWarnings.isEnabled"],
  });
  const canHoldNow = repricesNightly && warnsAboutChanges;
  return (
    <SettingsSection
      title={t("business.priceWarnings.settings.heading")}
      description={t("business.priceWarnings.settings.description")}
    >
      <Surface style={{ gap: SPACING.md }}>
        <Controller
          control={control}
          name="sell.priceWarnings.isEnabled"
          render={({ field }) => (
            <SwitchRow
              title={t("business.priceWarnings.settings.enable")}
              description={t("business.priceWarnings.settings.enableHint")}
              value={field.value}
              disabled={disabled}
              onValueChange={field.onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="sell.priceWarnings.percent"
          render={({ field, fieldState }) => (
            <DecimalTextField
              label={t("business.priceWarnings.settings.percent")}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              editable={!disabled}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <Controller
          control={control}
          name="sell.priceWarnings.amount"
          render={({ field, fieldState }) => (
            <DecimalTextField
              label={t("business.priceWarnings.settings.amount", { currency })}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              editable={!disabled}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <Controller
          control={control}
          name="sell.priceWarnings.minPrice"
          render={({ field, fieldState }) => (
            <DecimalTextField
              label={t("business.priceWarnings.settings.minPrice", { currency })}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              editable={!disabled}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <AppText size="xs" tone="secondary">
          {t("business.priceWarnings.settings.limitsHint")}
        </AppText>
      </Surface>
      {canHoldPrices ? (
        <Surface>
          <Controller
            control={control}
            name="sell.priceWarnings.holdsLargeChanges"
            render={({ field }) => (
              <SwitchRow
                title={t("business.pricingWorkspace.schedule.hold")}
                description={t(
                  canHoldNow
                    ? "business.pricingWorkspace.schedule.holdHint"
                    : "business.pricingWorkspace.schedule.holdNeeds",
                )}
                value={!!field.value && canHoldNow}
                disabled={disabled || !canHoldNow}
                onValueChange={field.onChange}
              />
            )}
          />
        </Surface>
      ) : null}
    </SettingsSection>
  );
}
