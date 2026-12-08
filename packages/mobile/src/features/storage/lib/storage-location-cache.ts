import type { QueryClient } from "@tanstack/react-query";
import { STORAGE_LOCATION_SORTS, type StorageLocation } from "@magic-vault/shared";
import {
  storageLocationQueryOptions,
  storageLocationsPageQueryOptions,
  storageLocationsQueryOptions,
} from "@/features/storage/api/storage";
import type { CardCacheSnapshot } from "@/lib/interfaces/undo";

export async function patchStorageLocationInCaches(
  queryClient: QueryClient,
  orgId: string | null,
  guid: string,
  patch: Partial<StorageLocation>,
): Promise<CardCacheSnapshot> {
  const listKey = storageLocationsQueryOptions(orgId, true).queryKey;
  const pageKeys = STORAGE_LOCATION_SORTS.map((sort) => storageLocationsPageQueryOptions(orgId, sort).queryKey);
  const locationKey = storageLocationQueryOptions(guid).queryKey;
  await Promise.all([listKey, ...pageKeys, locationKey].map((queryKey) => queryClient.cancelQueries({ queryKey })));
  const snapshot: CardCacheSnapshot = [
    [listKey, queryClient.getQueryData(listKey)],
    ...pageKeys.map((pageKey): CardCacheSnapshot[number] => [pageKey, queryClient.getQueryData(pageKey)]),
    [locationKey, queryClient.getQueryData(locationKey)],
  ];
  const renamed = (location: StorageLocation) => (location.guid === guid ? { ...location, ...patch } : location);
  queryClient.setQueryData(listKey, (data) => data?.map(renamed));
  for (const pageKey of pageKeys) {
    queryClient.setQueryData(pageKey, (data) =>
      data && { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.map(renamed) })) },
    );
  }
  queryClient.setQueryData(locationKey, (data) => (data ? renamed(data) : data));
  return snapshot;
}
