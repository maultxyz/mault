import { useConditionScaleQuery } from "@/hooks/use-condition-scale";
import { useCardQueryState } from "@/features/cards/api/use-card-filter-sort";
import { toScanStats } from "@/features/scanner/lib/compute-stats";
import { storageLocationCardsSummaryQueryOptions } from "@/features/storage/api/storage-locations";
import type { StorageLocationCardQueryState } from "@/lib/interfaces/storage";
import { EMPTY_FIELD_DEFINITIONS } from "@/lib/constants/storage";
import { useCardFiltersSearchParams } from "@/hooks/use-card-filters-search-params";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useStorageLocationCardQuery(
  locationGuid: string | undefined,
): StorageLocationCardQueryState {
  const { data: summary } = useQuery(
    storageLocationCardsSummaryQueryOptions(locationGuid),
  );
  const urlFilters = useCardFiltersSearchParams();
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
  } = useCardQueryState(
    summary?.sortableFields ?? EMPTY_FIELD_DEFINITIONS,
    urlFilters,
    {
      persistsSearchAndSortInUrl: true,
      filterFieldDefinitions: summary?.filterableFields ?? EMPTY_FIELD_DEFINITIONS,
    },
  );

  const debouncedSearch = searchQuery;
  const conditionScaleQuery = useConditionScaleQuery();
  const cardsQuery = useMemo(
    () => ({
      search: debouncedSearch.toLowerCase().trim(),
      sort: sortKey,
      filters,
      grouped: false,
      ...conditionScaleQuery,
    }),
    [debouncedSearch, sortKey, filters, conditionScaleQuery],
  );
  const stats = useMemo(
    () => (summary ? toScanStats(summary.stats) : null),
    [summary],
  );

  return {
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
    cardsQuery,
    stats,
  };
}
