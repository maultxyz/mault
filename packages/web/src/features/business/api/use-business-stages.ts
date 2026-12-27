import { useBusinessAccess } from "@/features/business/api/use-business";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useStaffReportAvailable } from "@/features/business/api/use-staff-report-available";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  BUSINESS_ACCURACY_VIEW,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_PAGE_VIEW_PATHS,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAFF_VIEW,
  BUSINESS_STAGE_VIEWS,
} from "@/lib/constants/business";
import type { AvailableBusinessStage, BusinessStageView } from "@/lib/interfaces/business";
import { BUSINESS_STAGES } from "@magic-vault/shared";

export function useBusinessWorkflowEnabled(): boolean {
  return useFeatureFlag("businessWorkflow");
}

export function useBusinessStages(): AvailableBusinessStage[] {
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const hasMobileShopTools = useFeatureFlag("mobileShopTools");
  const showsStaffReport = useStaffReportAvailable();
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const isViewAvailable = (view: BusinessStageView) => {
    if (view === BUSINESS_LISTINGS_VIEW) return isWorkflowEnabled && canListOnMarketplaces;
    if (view === BUSINESS_CATALOGS_VIEW) return !isMobile || !!access?.canManageCatalogs;
    if (view === BUSINESS_SALES_VIEW) return !access || access.isLocked || access.canViewSales;
    if (view === BUSINESS_RESERVATIONS_VIEW) return !access || access.isLocked || access.canManageReservations;
    if (view === BUSINESS_LABELS_VIEW) return !isMobile || hasMobileShopTools;
    if (view === BUSINESS_ACCURACY_VIEW) return !isMobile || hasMobileShopTools;
    if (view === BUSINESS_STAFF_VIEW) return showsStaffReport;
    return true;
  };
  return BUSINESS_STAGES.flatMap((stage) => {
    const stageViews: readonly BusinessStageView[] = BUSINESS_STAGE_VIEWS[stage];
    const views = stageViews.filter(isViewAvailable);
    return views.length > 0 ? [{ stage, views, path: BUSINESS_PAGE_VIEW_PATHS[views[0]] }] : [];
  });
}
