import { intakeLotPath, PRICING_CHANGES_PATH } from "@/lib/constants/business";
import { COLLECTIONS_PATH } from "@/lib/constants/collections";
import { STORAGE_LOCATION_SEARCH_PARAM, STORAGE_PATH } from "@/lib/constants/storage";
import { bulkJobDestination, type BulkJob } from "@magic-vault/shared";

export function bulkJobPath(job: BulkJob): string | null {
  const destination = bulkJobDestination(job);
  switch (destination?.page) {
    case "intakeLot":
      return intakeLotPath(destination.guid!);
    case "collection":
      return `${COLLECTIONS_PATH}/${destination.guid}`;
    case "storageLocation":
      return `${STORAGE_PATH}?${STORAGE_LOCATION_SEARCH_PARAM}=${destination.guid}`;
    case "priceChanges":
      return PRICING_CHANGES_PATH;
    case undefined:
      return null;
  }
}
