import { DeferredSearchInput } from "@/components/deferred-search-input";
import { LoadingResults } from "@/components/loading-results";
import { CARD_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import {
  type GroupedScannedCard,
  EMPTY_CARD_FILTERS,
} from "@magic-vault/shared";
import { useEffect, useRef, useState } from "react";
import { MobileCardActionsDrawer } from "@/features/scanner/components/mobile-card-actions-drawer";
import { EmptyState } from "@/components/empty-state";
import { Callout } from "@/components/callout";
import { useInView } from "@/hooks/use-in-view";
import { MOBILE_CARD_LIST_LOAD_AHEAD_MARGIN, MOBILE_MONITOR_TOOLBAR_HEIGHT } from "@/lib/constants/scanner";
import { Button } from "@/components/ui/button";
import {
  MOBILE_FILTER_CHIP_CLASS,
  MOBILE_ICON_BUTTON_CLASS,
} from "@/lib/constants/nav";
import { Skeleton } from "@/components/ui/skeleton";
import { CardViewOptionsDrawer } from "@/features/cards/components/card-view-options-drawer";
import { ClearCardQueryButton } from "@/features/cards/components/clear-card-query-button";
import { MobileCardTile } from "@/features/scanner/components/mobile-card-tile";
import { MobileCardQuickFilterChips } from "@/features/collections/components/mobile-card-quick-filter-chips";
import type { MobileMonitorCardsProps } from "@/lib/interfaces/scanner";
import {
  IconCards,
  IconChevronRight,
  IconListCheck,
  IconPhotoOff,
  IconSearch,
  IconWifiOff,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { usePriceSource } from "@/hooks/use-price-source";
import { STATS_COLLECTION_PARAM, STATS_PATH } from "@/lib/constants/stats";

export function MobileMonitorCards({
  cards,
  status,
  binCount,
  canEditCards,
  onStartReview,
  unmatchedCount,
  onOpenUnmatched,
  collectionGuid,
  isPrivate = false,
}: MobileMonitorCardsProps) {
  const { t } = useTranslation("scanner");
  const { t: tCollections } = useTranslation("collections");
  const { format } = usePriceSource();
  const {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    sortableFields,
    filterableFields,
    showsAdvancedFilters,
    filters,
    setFilters,
    activeFilterCount,
    groupDuplicates,
    setGroupDuplicates,
    entries,
    isLoading,
    isRefreshing,
    hasMoreCards,
    isLoadingMoreCards,
    loadMoreCards,
    stats,
    cardCount,
    matchingCount,
    needsReviewCount,
    setOpenScanId,
  } = cards;

  const hasPricing = !!stats?.hasPricing;
  const isFiltered = !!searchQuery.trim() || activeFilterCount > 0;
  const showUnmatchedChip = unmatchedCount > 0 && !!onOpenUnmatched;

  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);
  const isNearListEnd = useInView(loadMoreSentinelRef, {
    rootMargin: MOBILE_CARD_LIST_LOAD_AHEAD_MARGIN,
  });
  useEffect(() => {
    if (isNearListEnd && hasMoreCards) loadMoreCards();
  }, [isNearListEnd, hasMoreCards, loadMoreCards, entries.length]);

  const [actionsEntry, setActionsEntry] = useState<GroupedScannedCard | null>(
    null,
  );

  return (
    <>
      <div className="sticky top-0 z-10 bg-background/85 px-4 py-3 backdrop-blur-xl">
        <div className="flex gap-1.5">
          <DeferredSearchInput
            value={searchQuery}
            onValueChange={setSearchQuery}
            placeholder={t("mobileMonitor.searchPlaceholder")}
            delayMs={CARD_LIST_SEARCH_DEBOUNCE_MS}
            isLoading={isRefreshing}
            variant="mobile"
          />
          {(!!searchQuery.trim() || activeFilterCount > 0) && (
            <ClearCardQueryButton
              searchQuery={searchQuery}
              activeFilterCount={activeFilterCount}
              className={MOBILE_ICON_BUTTON_CLASS}
              onClear={() => {
                setSearchQuery("");
                setFilters(EMPTY_CARD_FILTERS);
              }}
            />
          )}
          <CardViewOptionsDrawer
            sortKey={sortKey}
            onSortChange={setSortKey}
            sortableFields={sortableFields}
            filterableFields={filterableFields}
            showsAdvancedFilters={showsAdvancedFilters}
            activeFilters={filters}
            onFiltersChange={setFilters}
            activeFilterCount={activeFilterCount}
            availableRarities={stats?.rarities ?? []}
            availableColors={stats?.colors ?? []}
            availableFoilTypes={stats?.foilTypes ?? []}
            binCount={binCount}
            groupDuplicates={groupDuplicates}
            onGroupDuplicatesChange={setGroupDuplicates}
            triggerClassName={MOBILE_ICON_BUTTON_CLASS}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2 pb-2">
        <div className="flex gap-1.5 overflow-x-auto px-4">
          {canEditCards && needsReviewCount > 0 && onStartReview && (
            <Button
              className={MOBILE_FILTER_CHIP_CLASS}
              onClick={onStartReview}
            >
              <IconListCheck />
              {t("mobileMonitor.review", { count: needsReviewCount })}
            </Button>
          )}
          {showUnmatchedChip && (
            <Button
              variant="outline"
              className={MOBILE_FILTER_CHIP_CLASS}
              onClick={onOpenUnmatched}
            >
              <IconPhotoOff />
              {t("unmatchedCardsPanel.heading", { count: unmatchedCount })}
            </Button>
          )}
          <MobileCardQuickFilterChips
            filters={filters}
            onFiltersChange={setFilters}
            stats={stats}
            offersNeedsReview={false}
          />
        </div>
        {cardCount > 0 && (
          <Link
            to={`${STATS_PATH}?${new URLSearchParams({ [STATS_COLLECTION_PARAM]: collectionGuid })}`}
            className="flex min-h-8 items-center gap-1 self-start px-4 text-sm font-medium text-foreground tabular-nums"
          >
            <PrivateLockIcon isPrivate={isPrivate} />
            <span>
              {[
                t("cardCount", { count: isFiltered ? matchingCount : cardCount }),
                !isFiltered && hasPricing && stats ? format(stats.totalValue) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <IconChevronRight aria-hidden="true" className="size-4 text-foreground/70" />
            <span className="sr-only">{tCollections("page.viewStats")}</span>
          </Link>
        )}
      </div>

      {status === "error" && (
        <Callout variant="error" icon={IconWifiOff} className="mx-4 mt-4">
          {t("monitorPage.connectFailed")}
        </Callout>
      )}

      {isLoading && entries.length === 0 ? (
        <div
          role="status"
          aria-busy="true"
          className="grid grid-cols-3 gap-x-3 gap-y-5 px-4 pt-2 pb-4"
        >
          <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-1.5">
              <Skeleton className="aspect-[2.5/3.5] w-full rounded-lg" />
              <div className="flex min-w-0 flex-col gap-1 px-0.5">
                <Skeleton className="h-3 w-3/4 rounded-sm" />
                <Skeleton className="h-3 w-1/2 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : cardCount === 0 ? (
        <EmptyState
          icon={IconCards}
          title={t("monitorPage.noCardsScannedYet")}
        />
      ) : matchingCount === 0 ? (
        <EmptyState
          icon={IconSearch}
          title={t("monitorPage.noCardsMatchSearch")}
        />
      ) : (
        <LoadingResults
          isLoading={isRefreshing}
          isAnnounced={false}
          stickyTop={MOBILE_MONITOR_TOOLBAR_HEIGHT}
          contentClassName="grid grid-cols-3 gap-x-3 gap-y-5 px-4 pt-2 pb-4"
        >
          {entries.map((entry) => (
            <MobileCardTile
              key={entry.scanId}
              entry={entry}
              hasPricing={!stats || hasPricing}
              onOpen={() => setOpenScanId(entry.scanId)}
              onLongPress={
                canEditCards ? () => setActionsEntry(entry) : undefined
              }
            />
          ))}
        </LoadingResults>
      )}

      <div ref={loadMoreSentinelRef} className="px-4 pb-8">
        {isLoadingMoreCards && (
          <p role="status" className="text-center text-xs text-foreground/70">
            {t("mobileMonitor.loadingMore")}
          </p>
        )}
      </div>
      {canEditCards && (
        <MobileCardActionsDrawer
          entry={actionsEntry}
          onClose={() => setActionsEntry(null)}
        />
      )}
    </>
  );
}
