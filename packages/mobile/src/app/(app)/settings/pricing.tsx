import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { PricingSettingsPage } from "@/features/business/components/pricing-settings-page";
import { BUSINESS_PRICING_PATH } from "@/lib/constants/business";

export default function PricingSettingsScreen() {
  const { t } = useTranslation();
  const hasBusinessTools = useHasBusinessTools();
  if (hasBusinessTools) return <Redirect href={BUSINESS_PRICING_PATH} />;
  return <PricingSettingsPage title={t("settings.sections.pricing.title")} />;
}
