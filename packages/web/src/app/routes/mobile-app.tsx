import { MarketingClosingPanel } from "@/components/marketing-closing-panel";
import { MarketingPage } from "@/components/marketing-page";
import { AppStoreButton } from "@/features/mobile-app/components/app-store-button";
import { MobileAppFeatures } from "@/features/mobile-app/components/features";
import { MobileAppHero } from "@/features/mobile-app/components/hero";
import { usePageMeta } from "@/hooks/use-page-meta";
import { MOBILE_APP_PATH } from "@/lib/constants/mobile-app";
import { useTranslation } from "react-i18next";

export default function MobileAppPage() {
  const { t } = useTranslation("mobileApp");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: MOBILE_APP_PATH,
  });

  return (
    <MarketingPage>
      <MobileAppHero />
      <MobileAppFeatures />
      <MarketingClosingPanel heading={t("closing.heading")} subtitle={t("closing.subtitle")}>
        <AppStoreButton />
      </MarketingClosingPanel>
    </MarketingPage>
  );
}
