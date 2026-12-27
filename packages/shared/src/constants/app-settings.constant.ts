import type {
  AppLimits,
  DataSections,
  VisionWorkLocations,
} from "../interfaces/app-settings.interface";

export const DEFAULT_STORAGE_LOCATIONS_PER_ORG = 250;
export const STORAGE_LOCATIONS_PER_ORG_MAX = 100_000;
export const DEFAULT_APP_LIMITS: AppLimits = {
  storageLocationsPerOrg: DEFAULT_STORAGE_LOCATIONS_PER_ORG,
};
export const STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE = "storage_location_limit_reached";
export const STORAGE_LOCATION_CREATIONS_PER_HOUR_MIN = 1000;
export const STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE = "storage_location_creation_rate_limited";
export const DATA_SECTION_KEYS = [
  "scanPhotos",
  "scanDiagnostics",
  "changeHistory",
  "priceHistory",
  "scanStats",
  "restorableDeletes",
  "matchValidation",
] as const;
export const DEFAULT_DATA_SECTIONS: DataSections = {
  scanPhotos: true,
  scanDiagnostics: true,
  changeHistory: true,
  priceHistory: true,
  scanStats: true,
  restorableDeletes: true,
  matchValidation: true,
};
export const DEFAULT_SHOWS_MATCH_CONFIDENCE = true;
export const VISION_WORK_LOCATIONS = ["client", "server"] as const;
export const VISION_WORK_KINDS = ["embedding", "ocr"] as const;
export const DEFAULT_VISION_WORK_LOCATIONS: VisionWorkLocations = {
  embedding: "server",
  ocr: "server",
};
