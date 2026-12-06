import {
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
} from "./constants/app-settings.constant";
import type { StorageLocationCreateResult } from "./interfaces/app-settings.interface";

export class StorageLocationLimitReachedError extends Error {
  readonly storageLocationLimit: number;

  constructor(message: string, storageLocationLimit: number) {
    super(message);
    this.storageLocationLimit = storageLocationLimit;
  }
}

export class StorageLocationCreationRateLimitedError extends Error {
  readonly storageLocationsPerHour: number;

  constructor(message: string, storageLocationsPerHour: number) {
    super(message);
    this.storageLocationsPerHour = storageLocationsPerHour;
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
