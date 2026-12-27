import type {
  DATA_SECTION_KEYS,
  STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE,
  STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE,
  VISION_WORK_KINDS,
  VISION_WORK_LOCATIONS,
} from "../constants/app-settings.constant";
import type { z } from "zod";
import type { appSettingsFormSchema } from "../schemas/app-settings.schema";
import type { shareLinkLengthsFormSchema } from "../schemas/share-link-lengths.schema";
import type { Result } from "./result.interface";
import type { ShareLinkLengths } from "./share-link-lengths.interface";
import type { ShortLinkDomainChoices } from "./short-link-domains.interface";

export interface AppLimits {
  storageLocationsPerOrg: number;
}

export type DataSectionKey = (typeof DATA_SECTION_KEYS)[number];

export type DataSections = Record<DataSectionKey, boolean>;

export type VisionWorkLocation = (typeof VISION_WORK_LOCATIONS)[number];

export type VisionWorkKind = (typeof VISION_WORK_KINDS)[number];

export type VisionWorkLocations = Record<VisionWorkKind, VisionWorkLocation>;

export interface AdminAppSettings {
  shareLinkLengths: ShareLinkLengths;
  shortLinkDomains: ShortLinkDomainChoices;
  limits: AppLimits;
  dataSections: DataSections;
  visionWork: VisionWorkLocations;
  showsMatchConfidence: boolean;
}

export interface AdminAppSettingsResponse {
  settings: AdminAppSettings;
  defaults: AdminAppSettings;
  shortLinkBaseUrls: string[];
}

export interface StorageLocationCreateResult<T> extends Result<T> {
  errorCode?:
    | typeof STORAGE_LOCATION_LIMIT_REACHED_ERROR_CODE
    | typeof STORAGE_LOCATION_CREATION_RATE_LIMITED_ERROR_CODE;
  storageLocationLimit?: number;
}

export type AppSettingsFormValues = z.infer<typeof appSettingsFormSchema>;

export type ShareLinkLengthsFormValues = z.infer<typeof shareLinkLengthsFormSchema>;

export type AppSettingsSection =
  | "shareLinks"
  | "shortLinkDomains"
  | "limits"
  | "dataSections"
  | "visionWork"
  | "matchConfidence";

export interface ShareLinkLengthOptionField {
  name: keyof ShareLinkLengthsFormValues;
  copyKey: "tradeLinkHours" | "restrictedShareLinkHours" | "monitorLinkExpiryDays";
  maxValue: number;
  maxOptions: number;
}
