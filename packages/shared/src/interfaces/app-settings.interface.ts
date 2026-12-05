import type {
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
} from "../constants/app-settings.constant";
import type { Result } from "./result.interface";
import type { ShareLinkLengths } from "./share-link-lengths.interface";

export interface AppLimits {
  storageLocationsPerOrg: number;
}

export interface AdminAppSettings {
  shareLinkLengths: ShareLinkLengths;
  limits: AppLimits;
}

export interface AdminAppSettingsResponse {
  settings: AdminAppSettings;
  defaults: AdminAppSettings;
}

export interface StorageLocationCreateResult<T> extends Result<T> {
  errorCode?:
    | typeof STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE
    | typeof STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE;
  storageLocationLimit?: number;
}
