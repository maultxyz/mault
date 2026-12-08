import type { StorageLocation, StorageLocationSort } from "./interfaces/storage-locations.interface";
import { compareTextInNaturalOrder } from "./natural-text-order";

type SortableStorageLocation = Pick<StorageLocation, "name" | "capacity" | "usedSlots"> & {
  lastUsedAt: Date | string | null;
};

export function storageLocationFillFraction(location: Pick<StorageLocation, "capacity" | "usedSlots">): number | null {
  if (!location.capacity || location.capacity <= 0) return null;
  return Math.min(1, Math.max(0, (location.usedSlots ?? 0) / location.capacity));
}

function lastUsedTimeOf(location: SortableStorageLocation): number {
  return location.lastUsedAt ? new Date(location.lastUsedAt).getTime() : 0;
}

export function sortStorageLocations<T extends SortableStorageLocation>(locations: T[], sort: StorageLocationSort): T[] {
  const byName = (left: T, right: T) => compareTextInNaturalOrder(left.name, right.name);
  if (sort === "recent") {
    return [...locations].sort((left, right) => lastUsedTimeOf(right) - lastUsedTimeOf(left) || byName(left, right));
  }
  if (sort === "fullest") {
    return [...locations].sort(
      (left, right) =>
        (storageLocationFillFraction(right) ?? -1) - (storageLocationFillFraction(left) ?? -1) ||
        (right.usedSlots ?? 0) - (left.usedSlots ?? 0) ||
        byName(left, right),
    );
  }
  return [...locations].sort(byName);
}

export function parseStorageLocationSort(value: string | null | undefined): StorageLocationSort {
  return value === "recent" || value === "fullest" ? value : "name";
}
