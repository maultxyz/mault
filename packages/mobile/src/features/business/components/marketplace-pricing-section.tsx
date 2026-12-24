import { useTranslation } from "react-i18next";
import { Controller } from "react-hook-form";
import { Alert } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import {
  useMarketplacePriceUpdatesEnabled,
  useReleasedMarketplaces,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { BusinessSettingsFormProps, MarketplacePricingFieldsProps } from "@/lib/interfaces/business";

function MarketplacePricingFields({
  control,
  disabled,
  marketplaceKey,
  marketplaceName,
  updatesPricesAutomatically,
}: MarketplacePricingFieldsProps) {
  const { t } = useTranslation();
  const canSendPrices = useMarketplacePriceUpdatesEnabled();
  const liability = "business.pricingWorkspace.marketplaces.liability";
  const confirmSending = (onConfirm: () => void) =>
    Alert.alert(
      t(`${liability}.title`, { marketplace: marketplaceName }),
      t(`${liability}.description`, { marketplace: marketplaceName }),
      [
        { text: t(`${liability}.cancel`), style: "cancel" },
        { text: t(`${liability}.confirm`), onPress: onConfirm },
      ],
    );
  return (
    <Surface style={{ gap: SPACING.md }}>
      <AppText weight="semibold" accessibilityRole="header">
        {marketplaceName}
      </AppText>
      <Controller
        control={control}
        name={`sell.marketplaces.${marketplaceKey}.adjustPercent`}
        render={({ field, fieldState }) => (
          <DecimalTextField
            label={t("business.pricingWorkspace.marketplaces.adjust")}
            allowsNegative
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            editable={!disabled}
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <AppText size="xs" tone="secondary">
        {t("business.pricingWorkspace.marketplaces.adjustHint")}
      </AppText>
      {!updatesPricesAutomatically ? (
        <AppText size="xs" tone="secondary">
          {t("business.pricingWorkspace.marketplaces.pricingToolHint", { marketplace: marketplaceName })}
        </AppText>
      ) : canSendPrices ? (
        <Controller
          control={control}
          name={`sell.marketplaces.${marketplaceKey}.sendsAfterReprice`}
          render={({ field }) => (
            <SwitchRow
              title={t("business.pricingWorkspace.marketplaces.send")}
              description={t("business.pricingWorkspace.marketplaces.sendHint", { marketplace: marketplaceName })}
              value={field.value}
              disabled={disabled}
              onValueChange={(isOn) => {
                if (isOn) confirmSending(() => field.onChange(true));
                else field.onChange(false);
              }}
            />
          )}
        />
      ) : null}
    </Surface>
  );
}

export function MarketplacePricingSection({ control, disabled }: BusinessSettingsFormProps) {
  const { t } = useTranslation();
  const marketplaces = useReleasedMarketplaces();
  return (
    <SettingsSection
      title={t("business.pricingWorkspace.views.marketplaces")}
      description={t("business.pricingWorkspace.marketplaces.description")}
    >
      {marketplaces.map(({ key, name, integration }) => (
        <MarketplacePricingFields
          key={key}
          control={control}
          disabled={disabled}
          marketplaceKey={key}
          marketplaceName={name}
          updatesPricesAutomatically={integration.priceUpdates === "automatic"}
        />
      ))}
    </SettingsSection>
  );
}
