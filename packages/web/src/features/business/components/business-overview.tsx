import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessOverviewFlow } from "@/features/business/components/business-overview-flow";
import { BusinessOverviewPerformance } from "@/features/business/components/business-overview-performance";
import { BusinessOverviewSkeleton } from "@/features/business/components/business-overview-skeleton";
import { BusinessOverviewStock } from "@/features/business/components/business-overview-stock";
import { BusinessOverviewTodo } from "@/features/business/components/business-overview-todo";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { BUSINESS_OVERVIEW_TOUR } from "@/features/business/lib/business-tours";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_CIRCLE_BUTTON_CLASS, MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { BusinessOverviewSectionProps } from "@/lib/interfaces/business";
import { SettingsSectionHeadingLevelContext } from "@/lib/settings-section-context";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function BusinessOverviewBody({ overview }: BusinessOverviewSectionProps) {
  const isMobile = useIsMobile();
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const priceWarnings = usePriceWarningSummary();
  const counts = { priceUpdateCardCount, priceWarningCardCount: priceWarnings?.count ?? 0 };
  return (
    <SettingsSectionHeadingLevelContext value={3}>
      <div className="flex flex-col gap-8 md:gap-5">
        {!isMobile && <BusinessOverviewFlow overview={overview} counts={counts} />}
        <BusinessOverviewTodo overview={overview} counts={counts} />
        {!overview.areSalesHidden && <BusinessOverviewPerformance overview={overview} />}
        <BusinessOverviewStock overview={overview} />
      </div>
    </SettingsSectionHeadingLevelContext>
  );
}

export function BusinessOverviewDashboard() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const overview = useQuery(businessOverviewQueryOptions(orgId));

  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader
          title={t("overview.title")}
          actions={
            <BusinessTour tour={BUSINESS_OVERVIEW_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
          }
        >
          <BusinessMobileSectionTabs view="overview" />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader
          view="overview"
          actions={<BusinessTour tour={BUSINESS_OVERVIEW_TOUR} />}
        />
      )}
      <div className="flex w-full flex-col gap-6 p-4 md:gap-3 md:p-3">
        {access?.isLocked && <BusinessUpgradeCallout />}
        {overview.isPending ? (
          <BusinessOverviewSkeleton />
        ) : overview.data ? (
          <BusinessOverviewBody overview={overview.data} />
        ) : (
          <LoadErrorCallout
            message={t("errors.loadFailed")}
            onRetry={() => void overview.refetch()}
          />
        )}
      </div>
    </div>
  );
}
