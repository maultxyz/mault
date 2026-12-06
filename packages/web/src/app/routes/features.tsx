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
    <GuidePage footer={<GuideFooter showOpenSourceLink showSignInLink />}>
      <GuideHero
        eyebrow={t("hero.eyebrow")}
        title={t("hero.title")}
        description={t("hero.description")}
      />
      <div className="mx-auto mt-10 max-w-6xl px-4 pb-16 md:pb-24 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
        <aside className="max-lg:hidden">
          <nav
            aria-label={t("sidebar.label")}
            className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6"
          >
            <FeatureGuideNav activeGuideKey={activeGuideKey} availability={availability} />
          </nav>
        </aside>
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
                  className="font-heading text-sm font-medium tracking-widest text-primary uppercase"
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
