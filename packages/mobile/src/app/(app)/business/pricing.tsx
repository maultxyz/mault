import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { PricingSettingsPage } from "@/features/business/components/pricing-settings-page";
import { PRICING_SETTINGS_TABS } from "@/lib/constants/business";

export default function BusinessPricingScreen() {
  const { t } = useTranslation();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  return (
    <PricingSettingsPage
      title={t("business.views.pricing")}
      initialTab={PRICING_SETTINGS_TABS.find((value) => value === tab)}
    />
  );
}
