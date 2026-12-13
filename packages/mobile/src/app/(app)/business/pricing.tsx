import { useTranslation } from "react-i18next";
import { PricingSettingsPage } from "@/features/business/components/pricing-settings-page";

export default function BusinessPricingScreen() {
  const { t } = useTranslation();
  return <PricingSettingsPage title={t("business.views.pricing")} />;
}
