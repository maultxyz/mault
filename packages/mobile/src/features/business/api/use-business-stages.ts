import { BUSINESS_STAGES } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-workflow-enabled";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useMobileShopToolsEnabled } from "@/features/business/api/use-mobile-shop-tools-enabled";
import { useDataSectionOn } from "@/hooks/use-data-section-on";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_ACCURACY_VIEW,
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_LABELS_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  BUSINESS_STAFF_VIEW,
  BUSINESS_STAGE_VIEWS,
} from "@/lib/constants/business";
import type { AvailableBusinessStage, BusinessStageView } from "@/lib/interfaces/business";

export function useBusinessStages(): AvailableBusinessStage[] {
  const { data: access } = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const hasShopTools = useMobileShopToolsEnabled();
  const hasSellingTools = useMobileSellingToolsEnabled();
  const showsChangeHistory = useDataSectionOn("changeHistory");
  const showsScanStats = useDataSectionOn("scanStats");
  const isViewAvailable = (view: BusinessStageView) => {
    if (view === BUSINESS_LISTINGS_VIEW) return isWorkflowEnabled && canListOnMarketplaces;
    if (view === BUSINESS_CATALOGS_VIEW) return !!access?.canManageCatalogs;
    if (view === BUSINESS_SALES_VIEW) return !access || access.isLocked || access.canViewSales;
    if (view === BUSINESS_RESERVATIONS_VIEW) return !access || access.isLocked || access.canManageReservations;
    if (view === BUSINESS_LABELS_VIEW || view === BUSINESS_ACCURACY_VIEW) return hasShopTools;
    if (view === BUSINESS_STAFF_VIEW) {
      return hasSellingTools && showsChangeHistory && showsScanStats && !!access?.canViewActivity;
    }
    return true;
  };
  return BUSINESS_STAGES.flatMap((stage) => {
    const stageViews: readonly BusinessStageView[] = BUSINESS_STAGE_VIEWS[stage];
    const views = stageViews.filter(isViewAvailable);
    return views.length > 0 ? [{ stage, views }] : [];
  });
}
