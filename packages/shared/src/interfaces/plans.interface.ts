import type { DataSections, VisionWorkLocations } from "./app-settings.interface";
import type { BillingShareLinkLengths } from "./share-link-lengths.interface";
import type { BillingShortLinkDomains } from "./short-link-domains.interface";
import type { FeatureFlagKey, ResolvedFeatureFlags } from "./feature-flags.interface";
import type {
  BILLING_INTERVALS,
  ORG_ACCESS_LOCK_ERROR_CODES,
  PAID_PLAN_KEYS,
  PLAN_FEATURE_KEYS,
  PLAN_KEYS,
  PLAN_LIMIT_KEYS,
  PUBLIC_PLAN_KEYS,
  SUBSCRIPTION_SUMMARY_PLAN_KEYS,
} from "../constants/plans.constant";

export type PlanKey = (typeof PLAN_KEYS)[number];
export type PublicPlanKey = (typeof PUBLIC_PLAN_KEYS)[number];
export type PaidPlanKey = (typeof PAID_PLAN_KEYS)[number];
export type PlanFeatureKey = (typeof PLAN_FEATURE_KEYS)[number];
export type PlanLimitKey = (typeof PLAN_LIMIT_KEYS)[number];
export type PlanFeatureOrLimitKey = PlanFeatureKey | PlanLimitKey;
export type PlanKeyReleaseFlags = Partial<Record<PlanFeatureOrLimitKey, FeatureFlagKey>>;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export interface PlanPriceInfo {
  amount: number;
  currency: string;
  interval: string;
}

export type PlanIntervalPrices = Record<BillingInterval, PlanPriceInfo | null>;

export type PaidPlanPrices = Record<PaidPlanKey, PlanIntervalPrices>;

export interface PlanSettings {
  features: Record<PlanFeatureKey, boolean>;
  limits: Record<PlanLimitKey, number | null>;
}

export type PlanConfig = Record<PlanKey, PlanSettings>;

export interface AdminPlanConfigResponse {
  config: PlanConfig;
  defaults: PlanConfig;
  billingEnabled: boolean;
  isLegacyPricingActive: boolean;
}

export type SubscriptionSummaryPlanKey =
  (typeof SUBSCRIPTION_SUMMARY_PLAN_KEYS)[number];

export interface MonthlyRecurringRevenue {
  currency: string;
  amountInMinorUnits: number;
}

export interface SubscriptionTierSummary {
  plan: SubscriptionSummaryPlanKey;
  subscriberCount: number;
  trialingSubscriberCount: number;
  monthlyRecurringRevenue: MonthlyRecurringRevenue[];
}

export interface AdminSubscriptionSummaryResponse {
  billingEnabled: boolean;
  tiers: SubscriptionTierSummary[];
  totalSubscriberCount: number;
  totalMonthlyRecurringRevenue: MonthlyRecurringRevenue[];
  unpricedSubscriberCount: number;
}

export interface BillingStatus {
  plan: PublicPlanKey;
  isLegacyPlan?: boolean;
  isPlanPreview?: boolean;
  status: string | null;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  interval?: BillingInterval | null;
  prices?: PlanIntervalPrices;
  planPrices?: PaidPlanPrices;
  cardsScannedToday: number;
  cardsScannedThisMonth?: number;
  dailyLimit: number | null;
  maxOrganizations?: number | null;
  limitedOrganizationCount?: number;
  newOrganizationStartsLocked?: boolean;
  maxMembersPerOrg?: number | null;
  memberCount?: number;
  maxConnectedSorters?: number | null;
  maxSoundRules?: number | null;
  soundRuleCount?: number;
  maxLedRules?: number | null;
  ledRuleCount?: number;
  maxNotificationRules?: number | null;
  notificationRuleCount?: number;
  maxCollections?: number | null;
  collectionCount?: number;
  chaosSort?: boolean;
  orderSort?: boolean;
  repacks?: boolean;
  customSounds?: boolean;
  fleetHealth?: boolean;
  storage?: boolean;
  storageLocationCount?: number;
  apiAccess?: boolean;
  businessTools?: boolean;
  reviewAutoCheck?: boolean;
  longShareLinks?: boolean;
  fullResolutionScanPhotos?: boolean;
  customCsvExports?: boolean;
  scanPhotoZips?: boolean;
  shareLinkLengths?: BillingShareLinkLengths;
  shortLinkDomains?: BillingShortLinkDomains;
  featureFlags?: ResolvedFeatureFlags;
  dataSections?: DataSections;
  visionWork?: VisionWorkLocations;
  showsMatchConfidence?: boolean;
}

export type BillingPlanTableRow =
  | {
      kind: "limit";
      key: PlanLimitKey;
      limit: number | null;
      used: number | null;
    }
  | {
      kind: "feature";
      key: PlanFeatureKey;
      included: boolean;
      used: number | null;
    };

export interface OrgAccessLockErrorBody {
  success: false;
  code: OrgAccessLockCode;
  message: string;
  limit: number;
}

export interface DailyScanLimitResetCountdown {
  hours: number;
  minutes: number;
}

export type OrgAccessLockCode = (typeof ORG_ACCESS_LOCK_ERROR_CODES)[number];

export interface OrgAccessLock {
  orgId: string;
  code: OrgAccessLockCode;
  limit: number;
}
