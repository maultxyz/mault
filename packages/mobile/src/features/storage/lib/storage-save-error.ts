import {
  STORAGE_LOCATION_NAME_TAKEN_MESSAGE,
  StorageLocationCreationRateLimitedError,
  StorageLocationLimitReachedError,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { PrivateInventoryError } from "@/lib/api/private-inventory-error";

export function storageSaveErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof StorageLocationLimitReachedError) {
    return t("storage.limitReached", { max: error.storageLocationLimit });
  }
  if (error instanceof StorageLocationCreationRateLimitedError) {
    return t("storage.creationRateLimited", { max: error.storageLocationsPerHour });
  }
  if (error instanceof Error && error.message === STORAGE_LOCATION_NAME_TAKEN_MESSAGE) return t("storage.nameTaken");
  if (error instanceof PrivateInventoryError) return error.message;
  return t("storage.saveFailed");
}
