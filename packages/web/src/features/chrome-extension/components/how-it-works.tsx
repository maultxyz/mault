import { MarketingStepList } from "@/components/marketing-step-list";
import { MarketingSection } from "@/components/marketing-section";
import type { MarketingFeatureItem } from "@/lib/interfaces/marketing-page";
import { useTranslation } from "react-i18next";

export function ChromeExtensionHowItWorks() {
  const { t } = useTranslation("chromeExtension");

  return (
    <MarketingSection
      id="how-it-works"
      heading={t("howItWorks.title")}
      subtitle={t("howItWorks.description")}
    >
      <MarketingStepList
        items={t("howItWorks.steps", { returnObjects: true }) as MarketingFeatureItem[]}
      />
    </MarketingSection>
  );
}
