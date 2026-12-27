import { SeasonalGarlandStrip } from "@/components/seasonal-decor";
import { LandingCta } from "@/features/landing/components/cta";
import { LandingFeatures } from "@/features/landing/components/features";
import { LandingHero } from "@/features/landing/components/hero";
import { LandingSorterPhoto } from "@/features/landing/components/sorter-photo";
import { LandingOpenSource } from "@/features/landing/components/open-source";
import { LandingPricing } from "@/features/landing/components/pricing";
import { LandingSupportedGames } from "@/features/landing/components/supported-games";
import { PublicAnnouncementBanner } from "@/components/public-announcement-banner";
import { MarketingPage } from "@/components/marketing-page";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { useTranslation } from "react-i18next";

export default function LandingPage() {
  const { t } = useTranslation("landing");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: "/",
  });
  useScrollToHash({ highlightTarget: false });

  return (
    <MarketingPage
      banner={<PublicAnnouncementBanner />}
      belowNav={<SeasonalGarlandStrip />}
    >
      <LandingHero />
      <LandingSupportedGames />
      <LandingSorterPhoto />
      <LandingFeatures />
      <LandingOpenSource />
      {IS_HOSTED_INSTANCE && <LandingPricing />}
      <LandingCta />
    </MarketingPage>
  );
}
