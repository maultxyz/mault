import { MarketingDemo } from "@/components/marketing-demo";
import { MarketingHero } from "@/components/marketing-hero";
import { buttonVariants } from "@/components/ui/button";
import { LandingCustomPcbGoalMet } from "@/features/landing/components/custom-pcb-goal-met";
import { HeroPileSort } from "@/features/landing/components/hero-pile-sort";
import { LandingMobileAppAnnouncement } from "@/features/landing/components/mobile-app-announcement";
import { LandingCommunityStats } from "@/features/landing/components/stats";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingHero() {
  const { t } = useTranslation("landing");

  return (
    <>
      <MarketingHero
        title={
          <Trans
            t={t}
            i18nKey="hero.title"
            components={{ br: <br className="xl:hidden" />, highlight: <span /> }}
          />
        }
        description={t("hero.subtitle")}
        note={t("hero.phoneNote")}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            to="/auth/sign-up"
            className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
          >
            {t("getStartedFree")}
          </Link>
          <a
            href="#features"
            className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
          >
            {t("hero.seeFeatures")}
          </a>
        </div>
      </MarketingHero>
      <div className={cn(MARKETING_CONTAINER_CLASS, "flex flex-col gap-3")}>
        {IS_HOSTED_INSTANCE && <LandingMobileAppAnnouncement />}
        <LandingCustomPcbGoalMet />
      </div>
      <section
        aria-labelledby="community-stats-heading"
        className={cn(MARKETING_CONTAINER_CLASS, "py-10 md:py-12")}
      >
        <LandingCommunityStats />
      </section>
      <MarketingDemo title={t("hero.demoTitle")}>
        <HeroPileSort />
      </MarketingDemo>
    </>
  );
}
