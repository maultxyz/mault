import { GuideFooter } from "@/components/guide-footer";
import { GuideHero } from "@/components/guide/guide-hero";
import { GuidePage } from "@/components/guide/guide-page";
import { FeatureGuideMobileNav } from "@/features/feature-guides/components/feature-guide-mobile-nav";
import { FeatureGuideNav } from "@/features/feature-guides/components/feature-guide-nav";
import { FeatureGuideSection } from "@/features/feature-guides/components/feature-guide-section";
import {
  FEATURE_GUIDE_GROUPS,
  FEATURE_GUIDE_KEYS,
} from "@/features/feature-guides/lib/feature-guides";
import { usePublicPricing } from "@/features/landing/api/use-public-pricing";
import { useActiveSectionId } from "@/hooks/use-active-section-id";
import { usePageMeta } from "@/hooks/use-page-meta";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { FEATURE_GUIDES_ACTIVE_SECTION_OFFSET_PX } from "@/lib/constants/feature-guides";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import type { FeatureGuidePlanAvailability } from "@/lib/interfaces/feature-guides";
import { GUIDE_PAGE_GUTTER_CLASS } from "@/lib/constants/guide";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function FeatureGuidesPage() {
  const { t } = useTranslation("features");
  const pricingState = usePublicPricing();
  const activeGuideKey = useActiveSectionId(
    FEATURE_GUIDE_KEYS,
    FEATURE_GUIDES_ACTIVE_SECTION_OFFSET_PX,
  );
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: MARKETING_PAGE_PATHS.features,
  });

  const availability: FeatureGuidePlanAvailability | null =
    IS_HOSTED_INSTANCE && pricingState.status === "loaded"
      ? {
          configs: pricingState.pricing.plans,
          maxConnectedSorters: pricingState.pricing.maxConnectedSorters,
          unreleasedPlanKeys: pricingState.pricing.unreleasedPlanKeys,
        }
      : null;

  return (
    <GuidePage
      footer={<GuideFooter showOpenSourceLink showSignInLink />}
      sidebar={
        <FeatureGuideNav activeGuideKey={activeGuideKey} availability={availability} />
      }
      sidebarLabel={t("sidebar.label")}
    >
      <GuideHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
      />
      <div className={cn(GUIDE_PAGE_GUTTER_CLASS, "mt-6 pb-16 md:pb-24")}>
        <div className="min-w-0">
          <FeatureGuideMobileNav activeGuideKey={activeGuideKey} availability={availability} />
          {FEATURE_GUIDE_GROUPS.map((group) => (
            <section
              key={group.key}
              aria-labelledby={`group-${group.key}`}
              className="pt-10 first:pt-6 lg:first:pt-0"
            >
              <div className="flex items-center gap-3 pb-2">
                <group.icon aria-hidden className="size-5 text-primary" />
                <h2
                  id={`group-${group.key}`}
                  className="font-heading text-sm font-medium text-primary"
                >
                  {t(`groups.${group.key}`)}
                </h2>
              </div>
              {group.guides.map((guide) => (
                <FeatureGuideSection
                  key={guide.key}
                  guide={guide}
                  availability={availability}
                />
              ))}
            </section>
          ))}
        </div>
      </div>
    </GuidePage>
  );
}
