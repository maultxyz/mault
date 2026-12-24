import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { PricingSettingsPage } from "@/features/business/components/pricing-settings-page";
import { PRICE_WARNINGS_PARAM_VALUE, PRICING_SETTINGS_TABS } from "@/lib/constants/business";

export default function BusinessPricingScreen() {
  const { t } = useTranslation();
  const { tab, attention } = useLocalSearchParams<{ tab?: string; attention?: string }>();
  return (
    <PricingSettingsPage
      title={t("business.views.pricing")}
      initialTab={PRICING_SETTINGS_TABS.find((value) => value === tab)}
      opensPriceWarnings={attention === PRICE_WARNINGS_PARAM_VALUE}
    />
  );
}
