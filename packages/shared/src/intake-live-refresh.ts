import type { IntakeLot } from "./interfaces/business.interface";
import type { CollectionsChangedEvent } from "./interfaces/collections.interface";

function changedCollectionGuids(event: CollectionsChangedEvent | null): string[] | null {
  if (event?.guids?.length) return event.guids;
  return event?.guid ? [event.guid] : null;
}

export function collectionsChangedEventTouchesOpenIntakeLots(
  event: CollectionsChangedEvent | null,
  cachedLots: Iterable<Pick<IntakeLot, "status" | "collectionGuid">>,
): boolean {
  const changedGuids = changedCollectionGuids(event);
  if (!changedGuids) return true;
  const changed = new Set(changedGuids);
  for (const lot of cachedLots) {
    if (lot.status === "open" && changed.has(lot.collectionGuid)) return true;
  }
  return false;
}
