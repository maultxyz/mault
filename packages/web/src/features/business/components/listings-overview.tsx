import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { StatGroup } from "@/components/stat-group";
import { Button } from "@/components/ui/button";
import { marketplacePriceUpdatesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import {
  useMarketplacePriceUpdatesEnabled,
  useReleasedMarketplaces,
} from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { ListingsCollections } from "@/features/business/components/listings-collections";
import { ListingsMarketplaces } from "@/features/business/components/listings-marketplaces";
import { ListingsTakeDown } from "@/features/business/components/listings-take-down";
import {
  collectionListingRows,
  focusListingsSection,
  marketplaceListingRows,
  onlyCollectionPath,
} from "@/features/business/lib/listings";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { marketplaceStatusQueryOptions } from "@/features/marketplaces/api/marketplaces";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { INTAKE_PATH, LISTED_CARDS_PATH, PRICING_UPDATES_PATH } from "@/lib/constants/business";
import {
  LISTINGS_COLLECTIONS_SECTION_ID,
  LISTINGS_FIGURES_GRID_CLASSES,
  LISTINGS_MARKETPLACES_SECTION_ID,
  LISTINGS_TAKE_DOWN_SECTION_ID,
} from "@/lib/constants/listings";
import type { ListingsOverviewProps } from "@/lib/interfaces/listings";
import type { StatGroupTile } from "@/lib/interfaces/stat-group";
import { MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS } from "@magic-vault/shared";
import { IconArchive, IconBuildingStore, IconCards, IconChecks, IconTag, IconUpload } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function ListingsOverview({ overview }: ListingsOverviewProps) {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId, access } = useBusinessAccess();
  const marketplaces = useReleasedMarketplaces();
  const canManage = access?.canManageListings ?? false;
  const showsPriceUpdates = useMarketplacePriceUpdatesEnabled() && canManage;
  const isSyncEnabled = useFeatureFlag("marketplaceSync");
  const showsActivity = isSyncEnabled && (canManage || (access?.canFulfilOrders ?? false));
  const priceUpdates = useQuery(marketplacePriceUpdatesQueryOptions(orgId, showsPriceUpdates));
  const statusQuery = useQuery({
    ...marketplaceStatusQueryOptions(orgId),
    enabled: !!orgId && showsActivity,
  });
  const statuses = statusQuery.data?.data?.marketplaces ?? null;
  const collectionRows = collectionListingRows(overview);
  const marketplaceRows = marketplaceListingRows({
    marketplaces,
    overview,
    priceUpdates: priceUpdates.data ?? null,
    statuses,
  });

  if (collectionRows.length === 0) {
    return (
      <EmptyState
        icon={IconBuildingStore}
        title={t("listings.empty.title")}
        description={t("listings.empty.description")}
        action={
          <Button nativeButton={false} render={<Link to={INTAKE_PATH} />}>
            {t("listings.empty.action")}
          </Button>
        }
      />
    );
  }

  const readyCardCount = overview.listingReadiness?.readyCardCount ?? 0;
  const notReadyCardCount = overview.listingReadiness?.notReadyCardCount ?? 0;
  const listedCardCount = collectionRows.reduce((sum, row) => sum + row.listedCardCount, 0);
  const recentlyListedCardCount = marketplaceRows.reduce((sum, row) => sum + row.recentlyListedCardCount, 0);
  const stockStatuses = (statuses ?? []).filter((status) => status.syncsStock && status.pendingStockRemovalCount > 0);
  const takeDownCardCount = stockStatuses.reduce((sum, status) => sum + status.pendingStockRemovalCount, 0);
  const openSection = (sectionId: string, path: string | null) =>
    path ? { to: path } : { onClick: () => focusListingsSection(sectionId) };

  const figures: StatGroupTile[] = [
    {
      key: "notReady",
      icon: IconCards,
      label: t("listings.columns.notReady"),
      value: notReadyCardCount,
      detail: t("listings.figures.notReady"),
      ...openSection(
        LISTINGS_COLLECTIONS_SECTION_ID,
        onlyCollectionPath(collectionRows, (row) => row.notReadyCardCount, (row) => row.notReadyPath),
      ),
    },
    {
      key: "ready",
      icon: IconChecks,
      label: t("listings.columns.ready"),
      value: readyCardCount,
      detail: t("listings.figures.ready"),
      ...openSection(
        LISTINGS_COLLECTIONS_SECTION_ID,
        onlyCollectionPath(collectionRows, (row) => row.readyCardCount, (row) => row.readyPath),
      ),
    },
    {
      key: "listed",
      icon: IconBuildingStore,
      label: t("listings.columns.listed"),
      value: listedCardCount,
      detail: t("listings.figures.listed", {
        formattedCount: recentlyListedCardCount.toLocaleString(i18n.language),
        hours: MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS,
      }),
      to: LISTED_CARDS_PATH,
    },
    ...(showsPriceUpdates && !(isMobile && priceUpdates.data?.totalUpdateCount === 0)
      ? [
          {
            key: "pricesToSend",
            icon: IconUpload,
            label: t("listings.columns.pricesToSend"),
            value: priceUpdates.data?.totalUpdateCount ?? null,
            detail: t("listings.figures.pricesToSend"),
            to: PRICING_UPDATES_PATH,
          },
        ]
      : []),
    ...(showsActivity && !(isMobile && statuses && takeDownCardCount === 0)
      ? [
          {
            key: "takeDown",
            icon: IconArchive,
            label: t("listings.columns.takeDown"),
            value: statuses ? takeDownCardCount : null,
            detail: t("listings.figures.takeDown"),
            onClick: () =>
              focusListingsSection(
                takeDownCardCount > 0 ? LISTINGS_TAKE_DOWN_SECTION_ID : LISTINGS_MARKETPLACES_SECTION_ID,
              ),
          },
        ]
      : []),
  ];

  const failedQueries = [priceUpdates, statusQuery].filter((query) => query.isError);
  const firstUnmarkedCollection = collectionRows.find((row) => row.notReadyCardCount > 0);

  return (
    <>
      <StatGroup
        heading={t("listings.figures.heading")}
        prominent
        isCompactOnPhones
        gridClassName={LISTINGS_FIGURES_GRID_CLASSES[figures.length]}
        tiles={figures}
      />
      {failedQueries.length > 0 && (
        <LoadErrorCallout
          message={t("listings.partialLoadFailed")}
          onRetry={() => failedQueries.forEach((query) => void query.refetch())}
        />
      )}
      {readyCardCount === 0 && listedCardCount === 0 && firstUnmarkedCollection && (
        <BusinessNextStep
          icon={IconTag}
          title={t("listings.nextStep.title")}
          description={t("listings.nextStep.description")}
          to={firstUnmarkedCollection.notReadyPath}
          actionLabel={t("listings.nextStep.action", { collection: firstUnmarkedCollection.name })}
        />
      )}
      {marketplaceRows.length > 0 && (
        <ListingsMarketplaces
          rows={marketplaceRows}
          showsActivity={showsActivity}
          showsPriceUpdates={showsPriceUpdates}
        />
      )}
      {stockStatuses.length > 0 && <ListingsTakeDown statuses={stockStatuses} canManage={canManage} />}
      <ListingsCollections rows={collectionRows} />
    </>
  );
}
