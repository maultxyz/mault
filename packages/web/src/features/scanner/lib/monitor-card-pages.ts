import type { MonitorCardPages } from "@/lib/interfaces/scanner";
import type { CollectionCardsPage, GroupedScannedCard } from "@magic-vault/shared";
import type { UseQueryResult } from "@tanstack/react-query";

export function combineMonitorCardPages(
  pageQueries: UseQueryResult<CollectionCardsPage>[],
): MonitorCardPages {
  const seenScanIds = new Set<string>();
  const entries: GroupedScannedCard[] = [];
  for (const pageQuery of pageQueries) {
    for (const entry of pageQuery.data?.items ?? []) {
      if (seenScanIds.has(entry.scanId)) continue;
      seenScanIds.add(entry.scanId);
      entries.push(entry);
    }
  }
  return {
    entries,
    firstPage: pageQueries[0]?.data,
    isRefreshing: pageQueries[0]?.isPlaceholderData ?? false,
    isFirstPagePending: pageQueries[0]?.isPending ?? true,
    isLoadingMoreCards: pageQueries.some(
      (pageQuery, page) => page > 0 && pageQuery.isPending,
    ),
  };
}
