import { Badge } from "@/components/ui/badge";
import { featureGuidePlanBadge } from "@/features/feature-guides/lib/feature-guide-plans";
import { FEATURE_GUIDE_GROUPS } from "@/features/feature-guides/lib/feature-guides";
import {
  FEATURE_GUIDE_PLAN_BADGE_VARIANTS,
  FEATURE_GUIDES_SIDEBAR_LINK_CLASS,
} from "@/lib/constants/feature-guides";
import type { FeatureGuideNavProps } from "@/lib/interfaces/feature-guides";
import { useTranslation } from "react-i18next";

export function FeatureGuideNav({
  activeGuideKey,
  availability,
  onNavigate,
}: FeatureGuideNavProps) {
  const { t } = useTranslation("features");

  return (
    <div className="flex flex-col gap-5">
      {FEATURE_GUIDE_GROUPS.map((group) => (
        <div key={group.key} className="flex flex-col gap-1">
          <p className="px-2 font-heading text-xs font-medium tracking-widest text-foreground/70 uppercase">
            {t(`groups.${group.key}`)}
          </p>
          <ul className="flex flex-col">
            {group.guides.map((guide) => {
              const badge = availability
                ? featureGuidePlanBadge(guide, availability)
                : null;
              return (
                <li key={guide.key}>
                  <a
                    href={`#${guide.key}`}
                    onClick={onNavigate}
                    aria-current={
                      guide.key === activeGuideKey ? "location" : undefined
                    }
                    className={FEATURE_GUIDES_SIDEBAR_LINK_CLASS}
                  >
                    <guide.icon aria-hidden className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">
                      {t(`guides.${guide.key}.title`)}
                    </span>
                    {badge?.kind === "requiresPlan" && (
                      <>
                        <Badge
                          aria-hidden
                          variant={FEATURE_GUIDE_PLAN_BADGE_VARIANTS[badge.plan]}
                        >
                          {t(`plans.names.${badge.plan}`)}
                        </Badge>
                        <span className="sr-only">
                          {t("sidebar.planBadge", {
                            plan: t(`plans.names.${badge.plan}`),
                          })}
                        </span>
                      </>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {availability && (
        <p className="px-2 text-xs text-foreground/70">{t("sidebar.badgeLegend")}</p>
      )}
    </div>
  );
}
