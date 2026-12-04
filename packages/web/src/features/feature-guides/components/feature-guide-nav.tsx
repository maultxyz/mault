import { FEATURE_GUIDE_GROUPS } from "@/features/feature-guides/lib/feature-guides";
import { FEATURE_GUIDES_SIDEBAR_LINK_CLASS } from "@/lib/constants/feature-guides";
import type { FeatureGuideNavProps } from "@/lib/interfaces/feature-guides";
import { useTranslation } from "react-i18next";

export function FeatureGuideNav({ activeGuideKey, onNavigate }: FeatureGuideNavProps) {
  const { t } = useTranslation("features");

  return (
    <div className="flex flex-col gap-5">
      {FEATURE_GUIDE_GROUPS.map((group) => (
        <div key={group.key} className="flex flex-col gap-1">
          <p className="px-2 font-heading text-xs font-medium tracking-widest text-foreground/70 uppercase">
            {t(`groups.${group.key}`)}
          </p>
          <ul className="flex flex-col">
            {group.guides.map((guide) => (
              <li key={guide.key}>
                <a
                  href={`#${guide.key}`}
                  onClick={onNavigate}
                  aria-current={guide.key === activeGuideKey ? "location" : undefined}
                  className={FEATURE_GUIDES_SIDEBAR_LINK_CLASS}
                >
                  <guide.icon aria-hidden className="size-4 shrink-0" />
                  <span className="min-w-0 truncate">{t(`guides.${guide.key}.title`)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
