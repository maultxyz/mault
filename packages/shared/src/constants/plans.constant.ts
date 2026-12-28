import type { PlanKeyReleaseFlags } from "../interfaces/plans.interface";

export const PLAN_KEYS = [
  "free",
  "enthusiast",
  "business",
  "legacyBusiness",
] as const;

export const PUBLIC_PLAN_KEYS = ["free", "enthusiast", "business"] as const;

export const LEGACY_BUSINESS_PLAN = "legacyBusiness";

export const LEGACY_BUSINESS_REPORTED_PLAN = "business";

export const PAID_PLAN_KEYS = ["enthusiast", "business"] as const;

export const DEFAULT_PAID_PLAN = "business";

export const SUBSCRIPTION_SUMMARY_PLAN_KEYS = [
  "enthusiast",
  "business",
  "legacyBusiness",
] as const;

export const PLAN_FEATURE_KEYS = [
  "chaosSort",
  "orderSort",
  "repacks",
  "customSounds",
  "fleetHealth",
  "storage",
  "apiAccess",
  "businessTools",
  "reviewAutoCheck",
  "longShareLinks",
  "fullResolutionScanPhotos",
  "customCsvExports",
  "scanPhotoZips",
] as const;

export const PLAN_LIMIT_KEYS = [
  "dailyScans",
  "organizations",
  "membersPerOrg",
  "connectedSorters",
  "soundRules",
  "ledRules",
  "notificationRules",
  "collections",
] as const;

export const PLAN_KEY_RELEASE_FLAGS: PlanKeyReleaseFlags = {
  ledRules: "ledRules",
  orderSort: "orderSort",
  organizations: "organizationMembershipLimit",
  fullResolutionScanPhotos: "fullResolutionScanPhotos",
  customCsvExports: "customCsvExports",
  scanPhotoZips: "scanPhotoZips",
};

export const PLAN_LIMIT_MAX = 1_000_000;

export const BILLING_INTERVALS = ["month", "year"] as const;

export const DEFAULT_BILLING_INTERVAL = "month";

export const PLAN_PREVIEW_HEADER = "X-Plan-Preview";

export const PLAN_PREVIEW_ROLE = "admin";

export const MEMBER_SEAT_LIMIT_ERROR_CODE = "member_seat_limit";

export const MEMBER_SEAT_LIMIT_HTTP_STATUS = 402;

export const ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE =
  "organization_membership_limit";

export const ORG_ACCESS_LOCK_ERROR_CODES = [
  MEMBER_SEAT_LIMIT_ERROR_CODE,
  ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE,
] as const;

export const ORG_ACCESS_LOCK_HTTP_STATUS = MEMBER_SEAT_LIMIT_HTTP_STATUS;

export const ENDED_SUBSCRIPTION_STATUSES = ["canceled", "incomplete_expired"] as const;
