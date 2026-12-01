import { MARKETING_HERO_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import { LandingCustomPcbGroupBuy } from "@/features/landing/components/custom-pcb-group-buy";
import { HeroSortingLine } from "@/features/landing/components/hero-sorting-line";
import { LandingCommunityStats, LandingPlatformStats } from "@/features/landing/components/stats";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IconArrowRight } from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingHero() {
  const { t } = useTranslation("landing");

  return (
    <section className="relative mx-auto flex max-w-6xl flex-col items-center gap-14 px-4 pt-16 pb-16 md:gap-20 md:pt-24 md:pb-24">
      <div className="flex flex-col items-center gap-7 text-center">
        <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "max-w-4xl animate-in fade-in slide-in-from-bottom-3 duration-700 motion-reduce:animate-none")}>
          <Trans
            t={t}
            i18nKey="hero.title"
            components={{
              br: <br />,
              highlight: <span className="text-primary" />,
            }}
          />
        </h1>
        <p className="max-w-2xl text-base/relaxed text-balance text-foreground/70 md:text-lg/relaxed">
          {t("hero.subtitle")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Link
            to="/auth/sign-up"
            className={cn(buttonVariants({ variant: "default", size: "lg" }))}
          >
            {t("getStartedFree")}
            <IconArrowRight size={16} />
          </Link>
          <a
            href="#features"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            {t("hero.seeFeatures")}
          </a>
        </div>
      </div>

      <div className="relative w-full animate-in fade-in slide-in-from-bottom-6 duration-1000 [animation-delay:150ms] [animation-fill-mode:both] motion-reduce:animate-none">
        <div
          aria-hidden
          className="public-glow absolute -inset-x-8 -top-16 bottom-1/3 -z-10 blur-2xl"
        />
        <div className="mb-12 flex justify-center md:mb-16">
          <LandingCustomPcbGroupBuy />
        </div>
        <div className="mb-12 md:mb-16">
          <LandingCommunityStats />
        </div>
        <div className="flex flex-col gap-10 md:gap-14">
          <HeroSortingLine />
          <LandingPlatformStats />
        </div>
      </div>
    </section>
  );
}
