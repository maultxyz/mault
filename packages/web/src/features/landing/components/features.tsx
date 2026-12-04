import { Button } from "@/components/ui/button";
import { FeatureSpotlightRow } from "@/features/landing/components/feature-spotlight-row";
import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { LANDING_FEATURE_SPOTLIGHTS } from "@/features/landing/lib/feature-highlights";
import { LANDING_SPOTLIGHT_BAND_TONES } from "@/lib/constants/landing";
import {
  MARKETING_BAND_TONE_CLASSES,
  MARKETING_PAGE_PATHS,
} from "@/lib/constants/marketing-pages";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingFeatures() {
  const { t } = useTranslation("landing");

  return (
    <section id="features" className="scroll-mt-14">
      <div className="mx-auto max-w-6xl px-4 pt-16 pb-10 md:pt-24 md:pb-14">
        <MarketingSectionHeader
          eyebrow={t("features.eyebrow")}
          heading={t("features.heading")}
          subtitle={t("features.subtitle")}
        />
      </div>

      {LANDING_FEATURE_SPOTLIGHTS.map((spotlight, index) => {
        const tone = LANDING_SPOTLIGHT_BAND_TONES[index % LANDING_SPOTLIGHT_BAND_TONES.length] ?? "plain";
        return (
          <div key={spotlight.key} className={MARKETING_BAND_TONE_CLASSES[tone].band}>
            <div className="mx-auto max-w-6xl px-4">
              <FeatureSpotlightRow
                spotlight={spotlight}
                isMirrored={index % 2 === 1}
                tone={tone}
              />
            </div>
          </div>
        );
      })}

      <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="flex flex-col items-center gap-4 text-center">
          <h3 className="text-3xl font-heading font-semibold tracking-tight text-balance md:text-4xl">
            {t("features.more.heading")}
          </h3>
          <p className="max-w-2xl text-base/relaxed text-foreground/70">
            {t("features.more.description")}
          </p>
          <Button
            size="lg"
            nativeButton={false}
            render={<Link to={MARKETING_PAGE_PATHS.features} />}
          >
            {t("features.more.cta")}
            <IconArrowRight aria-hidden />
          </Button>
        </div>
      </div>
    </section>
  );
}
