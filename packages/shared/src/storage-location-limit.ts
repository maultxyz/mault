import {
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
} from "./constants/app-settings.constant";
import type { StorageLocationCreateResult } from "./interfaces/app-settings.interface";

export class StorageLocationLimitReachedError extends Error {
  constructor(
    message: string,
    readonly storageLocationLimit: number,
  ) {
    super(message);
  }
}

export class StorageLocationCreationRateLimitedError extends Error {
  constructor(
    message: string,
    readonly storageLocationsPerHour: number,
  ) {
    super(message);
  }
}

export function throwIfStorageLocationLimitReached(result: StorageLocationCreateResult<unknown>): void {
  if (result.errorCode === STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE) {
    throw new StorageLocationLimitReachedError(result.message, result.storageLocationLimit ?? 0);
  }
  if (result.errorCode === STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE) {
    throw new StorageLocationCreationRateLimitedError(result.message, result.storageLocationLimit ?? 0);
  }
}
