import {
  SCAN_SAVE_INTAKE_REFRESH_KEY,
  SCAN_SAVE_INTAKE_REFRESH_MS,
  collectionsChangedEventTouchesOpenIntakeLots,
  createKeyedRefreshThrottle,
  type CollectionsChangedEvent,
  type IntakeLot,
  type PagedList,
} from "@magic-vault/shared";
import type { QueryClient } from "@tanstack/react-query";
import { businessKeys } from "@/features/business/api/business";

const throttleScanSaveIntakeRefresh = createKeyedRefreshThrottle(SCAN_SAVE_INTAKE_REFRESH_MS);

function cachedIntakeLots(queryClient: QueryClient): IntakeLot[] {
  const intakeRoot = businessKeys.intakeRoot();
  const openLots = queryClient
    .getQueriesData<IntakeLot[]>({ queryKey: [...intakeRoot, "open"] })
    .flatMap(([, lots]) => lots ?? []);
  const detailLots = queryClient
    .getQueriesData<IntakeLot>({ queryKey: [...intakeRoot, "lot"] })
    .flatMap(([, lot]) => (lot ? [lot] : []));
  const listedLots = queryClient
    .getQueriesData<PagedList<IntakeLot>>({ queryKey: [...intakeRoot, "list"] })
    .flatMap(([, page]) => page?.items ?? []);
  return [...openLots, ...detailLots, ...listedLots];
}

export function refreshIntakeQueriesAfterCollectionsChange(
  queryClient: QueryClient,
  event: CollectionsChangedEvent | null,
): void {
  if (!collectionsChangedEventTouchesOpenIntakeLots(event, cachedIntakeLots(queryClient))) {
    return;
  }
  const refresh = () => void queryClient.invalidateQueries({ queryKey: businessKeys.intakeRoot() });
  if (event?.onlyScanSaves) throttleScanSaveIntakeRefresh(SCAN_SAVE_INTAKE_REFRESH_KEY, refresh);
  else refresh();
}
