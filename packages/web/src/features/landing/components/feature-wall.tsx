import { FeatureSpotlightPanel } from "@/features/landing/components/feature-spotlight-panel";
import {
  FEATURE_WALL_GUIDES,
  FEATURE_WALL_SPOTLIGHT,
} from "@/features/landing/lib/feature-highlights";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingFeatureWall() {
  const { t } = useTranslation("features");

  return (
    <div className="relative">
      <span aria-hidden className="feature-wall-rows right-full mask-l-from-0%" />
      <span aria-hidden className="feature-wall-rows left-full mask-r-from-0%" />
      <span aria-hidden className="feature-wall-columns bottom-full mask-t-from-0%" />
      <span aria-hidden className="feature-wall-columns top-full mask-b-from-0%" />
      <div className="grid gap-px border bg-border lg:grid-cols-8 lg:grid-rows-[repeat(5,8.75rem)]">
        <div className="grid min-w-0 lg:col-span-4 lg:col-start-3 lg:row-span-4 lg:row-start-1">
          <FeatureSpotlightPanel spotlight={FEATURE_WALL_SPOTLIGHT} />
        </div>
        <ul className="grid grid-cols-3 gap-px sm:grid-cols-4 lg:contents">
          {FEATURE_WALL_GUIDES.map(({ key, icon: GuideIcon }) => (
            <li key={key} className="grid min-w-0">
              <Link
                to={`${MARKETING_PAGE_PATHS.features}#${key}`}
                className="flex min-h-28 flex-col items-center justify-center gap-2 bg-background p-2 text-center text-sm font-medium text-foreground/75 outline-none hover:bg-foreground/3 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <GuideIcon aria-hidden className="size-6" stroke={1.5} />
                <span className="max-w-full wrap-break-word hyphens-auto">
                  {t(`guides.${key}.title`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
