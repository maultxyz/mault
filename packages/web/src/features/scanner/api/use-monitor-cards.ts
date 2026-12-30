import { useConditionScaleQuery } from "@/hooks/use-condition-scale";
import { useCardQueryState } from "@/features/cards/api/use-card-filter-sort";
import { useCardViewPreferences } from "@/features/cards/api/use-card-view-preferences";
import { useLiveCollectionCardCaches } from "@/features/collections/api/use-live-collection-card-caches";
import {
  monitorCardsCountQueryOptions,
  monitorCardsPageQueryOptions,
  monitorCardsSummaryQueryOptions,
} from "@/features/scanner/api/monitor-cards";
import { toScanStats } from "@/features/scanner/lib/compute-stats";
import { ALL_CARDS_QUERY } from "@/lib/constants/card-filters";
import { useCardFiltersSearchParams } from "@/hooks/use-card-filters-search-params";
import {
  MONITOR_NEEDS_REVIEW_CARDS_QUERY,
  MONITOR_OPEN_CARD_PARAM,
} from "@/lib/constants/scanner";
import type {
  MonitorCardsSource,
  MonitorCardsState,
  SessionMonitorState,
} from "@/lib/interfaces/scanner";
import { useQueries, useQuery } from "@tanstack/react-query";
import { usePageSize } from "@/lib/page-size-store";
import { combineMonitorCardPages } from "@/features/scanner/lib/monitor-card-pages";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

export function useMonitorCards(
  session: SessionMonitorState,
  cardsSource: MonitorCardsSource,
  canEditCards: boolean,
  canOpenCards: boolean,
): MonitorCardsState {
  const { collection } = session;

  const fieldDefinitions = useMemo(
    () => collection?.game?.fieldDefinitions ?? [],
    [collection?.game?.fieldDefinitions],
  );
  const urlFilters = useCardFiltersSearchParams();
  const queryState = useCardQueryState(fieldDefinitions, urlFilters, {
    persistsSearchAndSortInUrl: true,
    offersDuplicatesSort: true,
  });

  const {
    viewMode,
    handleViewModeChange,
    groupDuplicates,
    handleGroupDuplicatesChange,
  } = useCardViewPreferences();

  const debouncedSearch = queryState.searchQuery;
  const conditionScaleQuery = useConditionScaleQuery();
  const cardsQuery = useMemo(
    () => ({
      search: debouncedSearch.toLowerCase().trim(),
      sort: queryState.sortKey,
      filters: queryState.filters,
      grouped: groupDuplicates,
      ...conditionScaleQuery,
    }),
    [debouncedSearch, queryState.sortKey, queryState.filters, groupDuplicates, conditionScaleQuery],
  );

  const [loadedPageCount, setLoadedPageCount] = useState(1);
  const pageSize = usePageSize();
  useEffect(() => {
    setLoadedPageCount(1);
  }, [cardsQuery, cardsSource.collectionGuid, pageSize]);

  const { entries, firstPage, isFirstPagePending, isRefreshing, isLoadingMoreCards } =
    useQueries({
      queries: Array.from({ length: loadedPageCount }, (_, page) =>
        monitorCardsPageQueryOptions(cardsSource, cardsQuery, page, pageSize),
      ),
      combine: combineMonitorCardPages,
    });
  const pageCount = firstPage
    ? Math.max(1, Math.ceil(firstPage.totalEntries / firstPage.pageSize))
    : 1;
  const hasMoreCards = loadedPageCount < pageCount;
  const loadMoreCards = useCallback(() => {
    if (isLoadingMoreCards || !hasMoreCards) return;
    setLoadedPageCount((count) => count + 1);
  }, [hasMoreCards, isLoadingMoreCards]);
  const { data: summary } = useQuery(
    monitorCardsSummaryQueryOptions(cardsSource, ALL_CARDS_QUERY),
  );

  const { data: reviewCount } = useQuery({
    ...monitorCardsCountQueryOptions(
      cardsSource,
      MONITOR_NEEDS_REVIEW_CARDS_QUERY,
    ),
    enabled: canEditCards && !!cardsSource.collectionGuid,
  });

  useLiveCollectionCardCaches(cardsSource.collectionGuid, session);

  const stats = useMemo(
    () => (summary ? toScanStats(summary.all, collection?.game?.key) : null),
    [summary, collection?.game?.key],
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const openScanId = canOpenCards
    ? (searchParams.get(MONITOR_OPEN_CARD_PARAM) ?? undefined)
    : undefined;

  const setOpenScanId = useCallback(
    (scanId: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (scanId) next.set(MONITOR_OPEN_CARD_PARAM, scanId);
          else next.delete(MONITOR_OPEN_CARD_PARAM);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return {
    ...queryState,
    cardsQuery,
    viewMode,
    setViewMode: handleViewModeChange,
    groupDuplicates,
    setGroupDuplicates: handleGroupDuplicatesChange,
    entries,
    isLoading: isFirstPagePending,
    isRefreshing,
    hasMoreCards,
    isLoadingMoreCards,
    loadMoreCards,
    stats,
    cardCount: summary?.all.totalCount ?? collection?.cardCount ?? 0,
    matchingCount: firstPage?.totalEntries ?? 0,
    needsReviewCount: reviewCount?.totalCount ?? 0,
    openScanId,
    setOpenScanId,
  };
}
