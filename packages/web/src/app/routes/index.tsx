import { SeasonalCornerDecor } from "@/components/seasonal-decor";
import { LandingCta } from "@/features/landing/components/cta";
import { LandingFeatures } from "@/features/landing/components/features";
import { LandingFooter } from "@/features/landing/components/footer";
import { LandingHero } from "@/features/landing/components/hero";
import { LandingOpenSource } from "@/features/landing/components/open-source";
import { LandingPricing } from "@/features/landing/components/pricing";
import { LandingSupportedGames } from "@/features/landing/components/supported-games";
import { PublicBackdrop } from "@/components/public-backdrop";
import { PublicAnnouncementBanner } from "@/components/public-announcement-banner";
import { PublicNav } from "@/components/public-nav";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useScrollToHash } from "@/hooks/use-scroll-to-hash";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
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
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <PublicBackdrop />
      <SeasonalCornerDecor corner="top-right" withHangingAccent className="size-28 max-md:size-16" />
      <PublicAnnouncementBanner />
      <PublicNav />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
        <LandingHero />
        <LandingSupportedGames />
        <LandingFeatures />
        <LandingOpenSource />
        {IS_HOSTED_INSTANCE && <LandingPricing />}
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
