import type { AppLimits } from "../interfaces/app-settings.interface";

export const DEFAULT_STORAGE_LOCATIONS_PER_ORG = 250;
export const STORAGE_LOCATIONS_PER_ORG_MAX = 100_000;
export const DEFAULT_APP_LIMITS: AppLimits = {
  storageLocationsPerOrg: DEFAULT_STORAGE_LOCATIONS_PER_ORG,
};
export const STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE = "storage_location_limit_reached";
