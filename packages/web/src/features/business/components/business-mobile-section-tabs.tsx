import { ViewTabs } from "@/components/view-tabs";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePlanLockedPath } from "@/hooks/use-plan-locked-path";
import {
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_MOBILE_PAGE_VIEWS,
  BUSINESS_PAGE_VIEW_PATHS,
  ORDERS_PATH,
} from "@/lib/constants/business";
import type {
  BusinessMobilePageView,
  BusinessMobileSectionTabsProps,
} from "@/lib/interfaces/business";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function BusinessMobileSectionTabs({ view }: BusinessMobileSectionTabsProps) {
  const { t } = useTranslation("business");
  const navigate = useNavigate();
  const { planLockFor } = usePlanLockedPath();
  const { access } = useBusinessAccess();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const views = BUSINESS_MOBILE_PAGE_VIEWS.filter(
    (candidate) => candidate !== BUSINESS_CATALOGS_VIEW || !!access?.canManageSettings,
  );

  useEffect(() => {
    scrollerRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [view]);

  if (planLockFor(ORDERS_PATH)) return null;
  return (
    <div ref={scrollerRef} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ViewTabs<BusinessMobilePageView>
        label={t("overview.title")}
        className="border-b-0"
        items={views.map((key) => ({ key, label: t(`views.${key}`) }))}
        value={view}
        onChange={(next) => navigate(BUSINESS_PAGE_VIEW_PATHS[next])}
      />
    </div>
  );
}
