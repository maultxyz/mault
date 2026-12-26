import { MarketingItemList } from "@/components/marketing-item-list";
import { MarketingSection } from "@/components/marketing-section";
import type { MarketingFeatureItem } from "@/lib/interfaces/marketing-page";
import { useTranslation } from "react-i18next";

export function ChromeExtensionFeatures() {
  const { t } = useTranslation("chromeExtension");

  return (
    <MarketingSection
      id="features"
      heading={t("features.title")}
      subtitle={t("features.description")}
    >
      <MarketingItemList
        items={t("features.items", { returnObjects: true }) as MarketingFeatureItem[]}
      />
    </MarketingSection>
  );
}
