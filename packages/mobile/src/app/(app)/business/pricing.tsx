import { Redirect, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { PricingSettingsPage } from "@/features/business/components/pricing-settings-page";
import {
  PRICE_REVIEW_ROUTE,
  PRICE_UPDATES_REVIEW_VIEW,
  PRICE_WARNINGS_PARAM_VALUE,
  PRICE_WARNINGS_REVIEW_VIEW,
  PRICING_SETTINGS_TABS,
  PRICING_UPDATES_TAB,
} from "@/lib/constants/business";

export default function BusinessPricingScreen() {
  const { t } = useTranslation();
  const { tab, attention } = useLocalSearchParams<{ tab?: string; attention?: string }>();
  if (attention === PRICE_WARNINGS_PARAM_VALUE) {
    return <Redirect href={{ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_WARNINGS_REVIEW_VIEW } }} />;
  }
  if (tab === PRICING_UPDATES_TAB) {
    return <Redirect href={{ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_UPDATES_REVIEW_VIEW } }} />;
  }
  return (
    <PricingSettingsPage
      title={t("business.views.pricing")}
      initialTab={PRICING_SETTINGS_TABS.find((value) => value === tab)}
    />
  );
}
