import { MarketingClosingPanel } from "@/components/marketing-closing-panel";
import { GetStartedButton } from "@/features/chrome-extension/components/get-started-button";
import { ChromeExtensionFeatures } from "@/features/chrome-extension/components/features";
import { ChromeExtensionHero } from "@/features/chrome-extension/components/hero";
import { ChromeExtensionHowItWorks } from "@/features/chrome-extension/components/how-it-works";
import { MarketingPage } from "@/components/marketing-page";
import { usePageMeta } from "@/hooks/use-page-meta";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { useTranslation } from "react-i18next";

export default function ChromeExtensionPage() {
  const { t } = useTranslation("chromeExtension");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: MARKETING_PAGE_PATHS.chromeExtension,
  });

  return (
    <MarketingPage>
      <ChromeExtensionHero />
      <ChromeExtensionFeatures />
      <ChromeExtensionHowItWorks />
      <MarketingClosingPanel heading={t("closing.heading")} subtitle={t("closing.subtitle")}>
        <GetStartedButton />
      </MarketingClosingPanel>
    </MarketingPage>
  );
}
