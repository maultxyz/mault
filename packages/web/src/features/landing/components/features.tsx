import { MarketingSection } from "@/components/marketing-section";
import { buttonVariants } from "@/components/ui/button";
import { FeatureSpotlightPanel } from "@/features/landing/components/feature-spotlight-panel";
import { LandingFeatureWall } from "@/features/landing/components/feature-wall";
import { LANDING_FEATURE_SPOTLIGHTS } from "@/features/landing/lib/feature-highlights";
import {
  MARKETING_PAGE_PATHS,
  MARKETING_PANEL_TITLE_CLASS,
} from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingFeatures() {
  const { t } = useTranslation("landing");

  return (
    <MarketingSection
      id="features"
      heading={t("features.heading")}
      subtitle={t("features.subtitle")}
    >
      <LandingFeatureWall />

      <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border bg-border md:mt-18 lg:grid-cols-2">
        {LANDING_FEATURE_SPOTLIGHTS.map((spotlight) => (
          <FeatureSpotlightPanel key={spotlight.key} spotlight={spotlight} />
        ))}
      </div>

      <p className="mx-auto mt-8 max-w-3xl text-center text-base/relaxed text-balance text-foreground/75">
        <strong className="font-semibold text-foreground">{t("features.stores.title")}</strong>{" "}
        {t("features.stores.description")}{" "}
        <Link
          to={`${MARKETING_PAGE_PATHS.features}#intake`}
          className="font-medium text-primary underline underline-offset-4"
        >
          {t("features.stores.cta")}
        </Link>
      </p>

      <div className="mx-auto mt-14 flex max-w-xl flex-col items-center gap-3 text-center md:mt-20">
        <h3 className={MARKETING_PANEL_TITLE_CLASS}>{t("features.more.heading")}</h3>
        <p className="text-base/relaxed text-pretty text-foreground/75">{t("features.more.description")}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <Link
            to="/auth/sign-up"
            className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
          >
            {t("getStartedFree")}
          </Link>
          <Link
            to={MARKETING_PAGE_PATHS.features}
            className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
          >
            {t("features.more.cta")}
          </Link>
        </div>
      </div>
    </MarketingSection>
  );
}
