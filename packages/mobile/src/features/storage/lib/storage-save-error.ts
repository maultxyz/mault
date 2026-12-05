import {
  STORAGE_LOCATION_NAME_TAKEN_MESSAGE,
  StorageLocationCreationRateLimitedError,
  StorageLocationLimitReachedError,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function storageSaveErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof StorageLocationLimitReachedError) {
    return t("storage.limitReached", { max: error.storageLocationLimit });
  }
  if (error instanceof StorageLocationCreationRateLimitedError) {
    return t("storage.creationRateLimited", { max: error.storageLocationsPerHour });
  }
  if (error instanceof Error && error.message === STORAGE_LOCATION_NAME_TAKEN_MESSAGE) return t("storage.nameTaken");
  return t("storage.saveFailed");
}
