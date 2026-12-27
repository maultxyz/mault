import { LoadErrorCallout } from "@/components/load-error-callout";
import { useBilling } from "@/features/billing/api/use-billing";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessReportPage } from "@/features/business/components/business-report-page";
import { ListingsOverview } from "@/features/business/components/listings-overview";
import { ListingsSkeleton } from "@/features/business/components/listings-skeleton";
import { BUSINESS_LISTINGS_VIEW, SHOP_CATALOGS_PATH } from "@/lib/constants/business";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";

export function ListingsPage() {
  const { t } = useTranslation("business");
  const { billing } = useBilling();
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const { orgId, access } = useBusinessAccess();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  if (billing && !(isWorkflowEnabled && canListOnMarketplaces)) {
    return <Navigate to={SHOP_CATALOGS_PATH} replace />;
  }
  return (
    <BusinessReportPage view={BUSINESS_LISTINGS_VIEW} description={t("listings.description")}>
      {access?.isLocked ? null : overview.isError ? (
        <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void overview.refetch()} />
      ) : !billing || !access || !overview.data ? (
        <ListingsSkeleton />
      ) : (
        <ListingsOverview overview={overview.data} />
      )}
    </BusinessReportPage>
  );
}
