import {
  collectionsChangedEventTouchesOpenIntakeLots,
  type CollectionsChangedEvent,
  type IntakeLot,
  type PagedList,
} from "@magic-vault/shared";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { BUSINESS_INTAKE_QUERY_KEY } from "@/lib/constants/business";

function cachedIntakeLots(queryClient: QueryClient): IntakeLot[] {
  const openLots = queryClient
    .getQueriesData<IntakeLot[]>({ queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "open"] })
    .flatMap(([, lots]) => lots ?? []);
  const detailLots = queryClient
    .getQueriesData<IntakeLot>({ queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "lot"] })
    .flatMap(([, lot]) => (lot ? [lot] : []));
  const listedLots = queryClient
    .getQueriesData<InfiniteData<PagedList<IntakeLot>>>({ queryKey: [...BUSINESS_INTAKE_QUERY_KEY, "list"] })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.items) ?? []);
  return [...openLots, ...detailLots, ...listedLots];
}

export function refreshIntakeQueriesAfterCollectionsChange(
  queryClient: QueryClient,
  event: CollectionsChangedEvent | null,
): void {
  if (!collectionsChangedEventTouchesOpenIntakeLots(event, cachedIntakeLots(queryClient))) return;
  void queryClient.invalidateQueries({ queryKey: BUSINESS_INTAKE_QUERY_KEY });
}
