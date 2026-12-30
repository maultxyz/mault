import { DeferredSearchInput } from "@/components/deferred-search-input";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { LoadingResults } from "@/components/loading-results";
import { MobileListSkeleton } from "@/components/mobile-list-skeleton";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { useBilling } from "@/features/billing/api/use-billing";
import { listedCardsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { ListedCardsFilterControls } from "@/features/business/components/listed-cards-filters";
import { ListedCardsMobileList, ListedCardsTable } from "@/features/business/components/listed-cards-list";
import { ReportToolbar } from "@/features/business/components/report-toolbar";
import { listedCardsFiltersFrom, withListedCardsFilters } from "@/features/business/lib/listed-cards";
import { CollectionCardDetailDrawer } from "@/features/cards/components/collection-card-detail-drawer";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { LISTINGS_PATH, SHOP_CATALOGS_PATH } from "@/lib/constants/business";
import { LISTED_CARDS_SKELETON_COLUMNS, LISTED_CARDS_SKELETON_ROWS } from "@/lib/constants/listings";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { CollectionCardReference } from "@/lib/interfaces/cards";
import type { ListedCardsFilters, ListedCardsResultsProps } from "@/lib/interfaces/listings";
import { toServerPagination } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { LISTED_CARDS_SEARCH_MAX_LENGTH, type ListedCard } from "@magic-vault/shared";
import { IconBuildingStore } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useSearchParams } from "react-router-dom";

function ListedCardsResults({ filters, onClearFilters }: ListedCardsResultsProps) {
  const { t, i18n } = useTranslation("business");
  const isMobile = useIsMobile();
  const { orgId } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const [openCard, setOpenCard] = useState<CollectionCardReference | null>(null);
  const listedCards = useQuery(listedCardsQueryOptions(orgId, { ...filters, page }));
  const isFiltered = filters.search !== "" || filters.marketplace !== null || filters.collectionGuid !== null;

  if (listedCards.isPending) {
    return (
      <SkeletonStatus>
        {isMobile ? (
          <MobileListSkeleton rows={LISTED_CARDS_SKELETON_ROWS} leading="thumbnail" hasTrailing rowClassName="py-3" />
        ) : (
          <TableSkeleton columns={LISTED_CARDS_SKELETON_COLUMNS} rows={LISTED_CARDS_SKELETON_ROWS} />
        )}
      </SkeletonStatus>
    );
  }
  if (!listedCards.data) {
    return <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void listedCards.refetch()} />;
  }
  const data = listedCards.data;
  if (data.total === 0) {
    return (
      <EmptyState
        icon={IconBuildingStore}
        title={t(isFiltered ? "search.noResultsTitle" : "listedCards.empty.title")}
        description={t(isFiltered ? "listedCards.empty.filtered" : "listedCards.empty.description")}
        action={
          isFiltered ? (
            <Button variant="outline" onClick={onClearFilters}>
              {t("listedCards.empty.clearFilters")}
            </Button>
          ) : (
            <Button variant="outline" nativeButton={false} render={<Link to={LISTINGS_PATH} />}>
              {t("listedCards.empty.action")}
            </Button>
          )
        }
      />
    );
  }
  const List = isMobile ? ListedCardsMobileList : ListedCardsTable;
  return (
    <div className="flex flex-col gap-2">
      <p role="status" className="text-xs text-foreground/70 tabular-nums">
        {t("listedCards.total", { count: data.total, formattedCount: data.total.toLocaleString(i18n.language) })}
      </p>
      <LoadingResults isLoading={listedCards.isPlaceholderData}>
        <List
          data={data}
          onOpen={({ collectionGuid, scanId }: ListedCard) => setOpenCard({ collectionGuid, scanId })}
        />
      </LoadingResults>
      <ListPagination
        alignsEnd
        pagination={toServerPagination({ ...data, items: data.cards }, setPage)}
        compact={isMobile}
      />
      <CollectionCardDetailDrawer
        card={openCard}
        missingCardMessage={t("listedCards.cardMissing")}
        onClose={() => setOpenCard(null)}
      />
    </div>
  );
}

export function ListedCardsPage() {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const { billing } = useBilling();
  const { access } = useBusinessAccess();
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const [params, setParams] = useSearchParams();
  if (billing && !(isWorkflowEnabled && canListOnMarketplaces)) {
    return <Navigate to={SHOP_CATALOGS_PATH} replace />;
  }
  const filters = listedCardsFiltersFrom(params);
  const changeFilters = (changed: Partial<ListedCardsFilters>) =>
    setParams((previous) => withListedCardsFilters(previous, changed), { replace: true });
  const title = t("listedCards.title");
  const description = t("listedCards.description");
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {isMobile ? (
        <MobilePageHeader title={title} subtitle={description} backTo={LISTINGS_PATH} />
      ) : (
        <PageHeader
          title={title}
          description={description}
          backTo={LISTINGS_PATH}
          backLabel={t("listedCards.back")}
          spansFullWidth
        />
      )}
      <div className="flex w-full flex-col gap-4 p-4 md:gap-3 md:px-3 md:py-2">
        {access?.isLocked ? (
          <BusinessUpgradeCallout />
        ) : (
          <>
            <ReportToolbar
              leading={
                <DeferredSearchInput
                  value={filters.search}
                  onValueChange={(search) => changeFilters({ search: search.trim() })}
                  placeholder={t("listedCards.searchPlaceholder")}
                  maxLength={LISTED_CARDS_SEARCH_MAX_LENGTH}
                  variant={isMobile ? "mobile" : "desktop"}
                  className={isMobile ? undefined : "w-64 flex-none"}
                />
              }
              filters={<ListedCardsFilterControls filters={filters} onChange={changeFilters} />}
            />
            <ListedCardsResults
              key={JSON.stringify(filters)}
              filters={filters}
              onClearFilters={() => changeFilters({ search: "", marketplace: null, collectionGuid: null })}
            />
          </>
        )}
      </div>
    </div>
  );
}
