import { businessOverviewTasks, type BusinessOverviewTaskKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { BusinessOverviewOpenWork } from "@/features/business/components/business-overview-open-work";
import { BusinessOverviewSales } from "@/features/business/components/business-overview-sales";
import { BusinessOverviewSetup } from "@/features/business/components/business-overview-setup";
import { BusinessOverviewSkeleton } from "@/features/business/components/business-overview-skeleton";
import { BusinessOverviewStock } from "@/features/business/components/business-overview-stock";
import { BusinessOverviewTasks } from "@/features/business/components/business-overview-tasks";
import { BusinessRecentSales } from "@/features/business/components/business-recent-sales";
import { CardsToListSheet } from "@/features/business/components/cards-to-list-sheet";
import { useMarketplaceSyncEnabled } from "@/features/marketplaces/api/use-marketplace-sync-enabled";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { useActiveOrgId } from "@/hooks/use-org";
import {
  BUSINESS_CATALOGS_VIEW,
  BUSINESS_INTAKE_VIEW,
  BUSINESS_LISTINGS_VIEW,
  BUSINESS_OVERVIEW_BAND_GAP,
  BUSINESS_OVERVIEW_SECTION_GAP,
  BUSINESS_PICKS_VIEW,
  BUSINESS_PRICING_PATH,
  BUSINESS_RESERVATIONS_VIEW,
  BUSINESS_SALES_VIEW,
  PRICE_REVIEW_ROUTE,
  PRICE_UPDATES_REVIEW_VIEW,
  PRICE_WARNINGS_REVIEW_VIEW,
} from "@/lib/constants/business";
import { MARKETPLACES_SETTINGS_PATH } from "@/lib/constants/settings";
import type { BusinessOverviewViewProps } from "@/lib/interfaces/business";

export function BusinessOverviewView({ stages, onOpenView, onOpenReadyPicks }: BusinessOverviewViewProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const overview = useQuery(businessOverviewQueryOptions(orgId));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canViewCosts = !!access.data?.canViewCosts;
  const priceUpdateCardCount = usePriceUpdateCardCount();
  const priceWarningCardCount = usePriceWarningSummary()?.count ?? 0;
  const { canReviewPrices } = useMobilePricing();
  const isMarketplaceSyncEnabled = useMarketplaceSyncEnabled();
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const [isListingSheetOpen, setIsListingSheetOpen] = useState(false);
  const { isRegularWidth } = useLayoutClass();
  const bandStyle = isRegularWidth ? { flex: 1, minWidth: 0, gap: BUSINESS_OVERVIEW_SECTION_GAP } : { gap: BUSINESS_OVERVIEW_SECTION_GAP };
  const data = overview.data;

  if (overview.isPending) return <BusinessOverviewSkeleton />;
  if (!data) {
    return (
      <QueryErrorState
        title={t("business.loadFailed")}
        error={overview.error}
        onRetry={() => void overview.refetch()}
        isRetrying={overview.isRefetching}
      />
    );
  }

  const counts = { priceUpdateCardCount, priceWarningCardCount };
  const canOpenListings = stages.some(({ views }) => views.includes(BUSINESS_LISTINGS_VIEW));
  const openReservations = () => onOpenView(BUSINESS_RESERVATIONS_VIEW);
  const openPriceReview = (view: "held" | "noPrice") =>
    canReviewPrices
      ? router.push({ pathname: PRICE_REVIEW_ROUTE, params: { view } })
      : router.push(BUSINESS_PRICING_PATH);
  const openTask: Record<BusinessOverviewTaskKey, () => void> = {
    readyForPickup: openReservations,
    toPull: openReservations,
    readyToComplete: isCatchUpEnabled ? onOpenReadyPicks : () => onOpenView(BUSINESS_PICKS_VIEW),
    takeDown: () =>
      isMarketplaceSyncEnabled ? router.push(MARKETPLACES_SETTINGS_PATH) : onOpenView(BUSINESS_LISTINGS_VIEW),
    heldPrices: () => openPriceReview("held"),
    noPrice: () => openPriceReview("noPrice"),
    priceWarnings: () =>
      router.push({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_WARNINGS_REVIEW_VIEW } }),
    priceUpdates: () => router.push({ pathname: PRICE_REVIEW_ROUTE, params: { view: PRICE_UPDATES_REVIEW_VIEW } }),
    readyToList: () => (canOpenListings ? onOpenView(BUSINESS_LISTINGS_VIEW) : setIsListingSheetOpen(true)),
  };

  return (
    <View style={{ gap: BUSINESS_OVERVIEW_BAND_GAP }}>
      <View
        style={
          isRegularWidth
            ? { flexDirection: "row", alignItems: "flex-start", gap: BUSINESS_OVERVIEW_SECTION_GAP }
            : { gap: BUSINESS_OVERVIEW_BAND_GAP }
        }
      >
        <View style={bandStyle}>
          <BusinessOverviewTasks tasks={businessOverviewTasks(data, counts)} onOpenTask={(key) => openTask[key]()} />
          <BusinessOverviewOpenWork overview={data} />
        </View>
        <View style={bandStyle}>
          {data.areSalesHidden ? null : (
            <BusinessOverviewSales
              overview={data}
              canViewCosts={canViewCosts}
              onOpenSales={() => onOpenView(BUSINESS_SALES_VIEW)}
            />
          )}
          <BusinessOverviewStock
            overview={data}
            canViewCosts={canViewCosts}
            onOpenIntakes={() => onOpenView(BUSINESS_INTAKE_VIEW)}
          />
          {data.workflow && !data.areSalesHidden ? (
            <BusinessRecentSales
              sales={data.workflow.recentSales}
              onOpenSales={() => onOpenView(BUSINESS_SALES_VIEW)}
            />
          ) : null}
        </View>
      </View>
      {canOpenListings ? null : (
        <>
          <BusinessOverviewSetup
            listingReadiness={data.listingReadiness}
            canManageCatalogs={!!access.data?.canManageCatalogs}
            onOpenCardsToList={() => setIsListingSheetOpen(true)}
            onOpenCatalogs={() => onOpenView(BUSINESS_CATALOGS_VIEW)}
          />
          <CardsToListSheet
            collections={data.listingReadiness?.collections ?? []}
            visible={isListingSheetOpen}
            onClose={() => setIsListingSheetOpen(false)}
          />
        </>
      )}
    </View>
  );
}
