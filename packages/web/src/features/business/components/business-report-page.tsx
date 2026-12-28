import { MobilePageHeader } from "@/components/mobile-page-header";
import { BusinessMobileSectionTabs } from "@/features/business/components/business-mobile-section-tabs";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { BusinessReportPageProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function BusinessReportPage({ view, description, children }: BusinessReportPageProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader title={t(`views.${view}`)} subtitle={description}>
          <BusinessMobileSectionTabs view={view} />
        </MobilePageHeader>
      ) : (
        <BusinessPageHeader view={view} description={description} />
      )}
      <div className="flex w-full flex-col gap-6 p-4 md:gap-3 md:px-3 md:py-2">
        {access?.isLocked && <BusinessUpgradeCallout />}
        {children}
      </div>
    </div>
  );
}
