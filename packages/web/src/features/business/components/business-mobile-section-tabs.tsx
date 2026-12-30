import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { ViewTabs } from "@/components/view-tabs";
import { useBusinessStages } from "@/features/business/api/use-business-stages";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import {
  BUSINESS_OVERVIEW_MAIN_VIEW,
  BUSINESS_PAGE_VIEW_PATHS,
  ORDERS_PATH,
} from "@/lib/constants/business";
import type {
  BusinessMobileSectionTabsProps,
  BusinessPageView,
} from "@/lib/interfaces/business";
import type { BusinessStage } from "@magic-vault/shared";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function BusinessMobileSectionTabs({ view }: BusinessMobileSectionTabsProps) {
  const { t } = useTranslation("business");
  const navigate = useNavigate();
  const { planLockFor } = usePlanLockedPath();
  const stages = useBusinessStages();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const currentStage = stages.find(({ views }) => views.some((candidate) => candidate === view));

  const selectedStage = currentStage?.stage ?? BUSINESS_OVERVIEW_MAIN_VIEW;

  useEffect(() => {
    const scroller = scrollerRef.current;
    const selectedTab = scroller?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!scroller || !selectedTab) return;
    scroller.scrollLeft =
      selectedTab.offsetLeft - (scroller.clientWidth - selectedTab.offsetWidth) / 2;
  }, [selectedStage]);

  if (planLockFor(ORDERS_PATH)) return null;
  return (
    <div className="flex flex-col gap-3">
      <div ref={scrollerRef} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <ViewTabs<BusinessStage | typeof BUSINESS_OVERVIEW_MAIN_VIEW>
          label={t("overview.title")}
          className="w-max border-b-0 max-md:gap-8"
          items={[
            { key: BUSINESS_OVERVIEW_MAIN_VIEW, label: t("views.overview") },
            ...stages.map(({ stage }) => ({ key: stage, label: t(`stages.${stage}`) })),
          ]}
          value={selectedStage}
          onChange={(next) =>
            navigate(stages.find(({ stage }) => stage === next)?.path ?? ORDERS_PATH)
          }
        />
      </div>
      {currentStage && currentStage.views.length > 1 && (
        <ResponsiveSegmented<BusinessPageView>
          label={t(`stages.${currentStage.stage}`)}
          items={currentStage.views.map((key) => ({ key, label: t(`views.${key}`) }))}
          value={view}
          onChange={(next) => navigate(BUSINESS_PAGE_VIEW_PATHS[next])}
        />
      )}
    </div>
  );
}
