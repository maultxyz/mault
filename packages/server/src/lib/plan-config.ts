import {
  MAX_CONNECTED_SORTERS,
  PLAN_FEATURE_KEYS,
  PLAN_KEYS,
  PLAN_LIMIT_KEYS,
  PLAN_LIMIT_MAX,
  type PlanConfig,
  type PlanFeatureKey,
  type PlanKey,
  type PlanLimitKey,
  type PlanSettings,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { orgBilling, planSettings } from "../db/schema";
import { currentPreviewPlan } from "./plan-preview";
import { refreshPricingMode } from "./pricing-mode";
import { refreshAppLimits } from "./app-limits";
import { refreshShareLinkLengths } from "./share-link-lengths";
import { refreshShortLinkDomainDefaults } from "./short-link-domains";
import { refreshFeatureFlags } from "./feature-flags";
import { PLAN_CONFIG_LOAD_RETRY_MS } from "./constants/timing";
import {
  ORG_BILLING_PLAN_CACHE_TTL_MS,
  ORG_BILLING_PLAN_CACHE_VARIANT_KEY,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
} from "./constants/org-settings-read-cache";
import { createOrgReadCache } from "./org-read-cache";
import {
  ENTHUSIAST_PLAN_DAILY_SCAN_LIMIT,
  ENTHUSIAST_PLAN_MAX_CONNECTED_SORTERS,
  ENTHUSIAST_PLAN_MAX_NOTIFICATION_RULES,
  ENTHUSIAST_PLAN_MAX_SOUND_RULES,
  ENTHUSIAST_PLAN_MAX_LED_RULES,
} from "./constants/billing";
import {
  FREE_PLAN_DAILY_SCAN_LIMIT,
  FREE_PLAN_MAX_CONNECTED_SORTERS,
  FREE_PLAN_MAX_NOTIFICATION_RULES,
  FREE_PLAN_MAX_SOUND_RULES,
  FREE_PLAN_MAX_LED_RULES,
  isBillingEnabled,
} from "./stripe";

export function defaultPlanConfig(): PlanConfig {
  return {
    free: {
      features: {
        chaosSort: false,
        orderSort: false,
        repacks: true,
        customSounds: true,
        fleetHealth: true,
        storage: false,
        apiAccess: false,
        businessTools: false,
        reviewAutoCheck: false,
        longShareLinks: false,
        fullResolutionScanPhotos: false,
        customCsvExports: false,
        scanPhotoZips: false,
      },
      limits: {
        dailyScans: FREE_PLAN_DAILY_SCAN_LIMIT,
        organizations: 1,
        membersPerOrg: null,
        connectedSorters: FREE_PLAN_MAX_CONNECTED_SORTERS,
        soundRules: FREE_PLAN_MAX_SOUND_RULES,
        ledRules: FREE_PLAN_MAX_LED_RULES,
        notificationRules: FREE_PLAN_MAX_NOTIFICATION_RULES,
        collections: null,
      },
    },
    enthusiast: {
      features: {
        chaosSort: true,
        orderSort: false,
        repacks: true,
        customSounds: true,
        fleetHealth: true,
        storage: true,
        apiAccess: false,
        businessTools: false,
        reviewAutoCheck: false,
        longShareLinks: true,
        fullResolutionScanPhotos: false,
        customCsvExports: true,
        scanPhotoZips: true,
      },
      limits: {
        dailyScans: ENTHUSIAST_PLAN_DAILY_SCAN_LIMIT,
        organizations: 1,
        membersPerOrg: null,
        connectedSorters: ENTHUSIAST_PLAN_MAX_CONNECTED_SORTERS,
        soundRules: ENTHUSIAST_PLAN_MAX_SOUND_RULES,
        ledRules: ENTHUSIAST_PLAN_MAX_LED_RULES,
        notificationRules: ENTHUSIAST_PLAN_MAX_NOTIFICATION_RULES,
        collections: null,
      },
    },
    business: {
      features: {
        chaosSort: true,
        orderSort: true,
        repacks: true,
        customSounds: true,
        fleetHealth: true,
        storage: true,
        apiAccess: true,
        businessTools: true,
        reviewAutoCheck: true,
        longShareLinks: true,
        fullResolutionScanPhotos: true,
        customCsvExports: true,
        scanPhotoZips: true,
      },
      limits: {
        dailyScans: null,
        organizations: null,
        membersPerOrg: null,
        connectedSorters: null,
        soundRules: null,
        ledRules: null,
        notificationRules: null,
        collections: null,
      },
    },
    legacyBusiness: {
      features: {
        chaosSort: true,
        orderSort: true,
        repacks: true,
        customSounds: true,
        fleetHealth: true,
        storage: true,
        apiAccess: true,
        businessTools: true,
        reviewAutoCheck: true,
        longShareLinks: true,
        fullResolutionScanPhotos: true,
        customCsvExports: true,
        scanPhotoZips: true,
      },
      limits: {
        dailyScans: null,
        organizations: null,
        membersPerOrg: null,
        connectedSorters: null,
        soundRules: null,
        ledRules: null,
        notificationRules: null,
        collections: null,
      },
    },
  };
}

let cachedConfig: PlanConfig = defaultPlanConfig();

const orgBillingPlanCache = createOrgReadCache<string>(
  "org.billingPlan",
  ORG_BILLING_PLAN_CACHE_TTL_MS,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

function toLimit(value: unknown, fallback: number | null): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value)) return fallback;
  return Math.min(Math.max(value, 0), PLAN_LIMIT_MAX);
}

function mergeSettings(
  defaults: PlanSettings,
  features: unknown,
  limits: unknown,
): PlanSettings {
  const storedFeatures = (features ?? {}) as Record<string, unknown>;
  const storedLimits = (limits ?? {}) as Record<string, unknown>;
  return {
    features: Object.fromEntries(
      PLAN_FEATURE_KEYS.map((key) => {
        const stored = storedFeatures[key];
        return [
          key,
          typeof stored === "boolean" ? stored : defaults.features[key],
        ];
      }),
    ) as PlanSettings["features"],
    limits: Object.fromEntries(
      PLAN_LIMIT_KEYS.map((key) => [
        key,
        key in storedLimits
          ? toLimit(storedLimits[key], defaults.limits[key])
          : defaults.limits[key],
      ]),
    ) as PlanSettings["limits"],
  };
}

export function parsePlanConfig(input: unknown): PlanConfig | null {
  if (!input || typeof input !== "object") return null;
  const defaults = defaultPlanConfig();
  const raw = input as Record<string, { features?: unknown; limits?: unknown }>;
  const config = {} as PlanConfig;
  for (const plan of PLAN_KEYS) {
    const entry = raw[plan];
    if (!entry || typeof entry !== "object") return null;
    config[plan] = mergeSettings(defaults[plan], entry.features, entry.limits);
  }
  return config;
}

let markPlanConfigLoaded: () => void;
export const whenPlanConfigIsLoaded = new Promise<void>((resolve) => {
  markPlanConfigLoaded = resolve;
});

export async function refreshPlanConfig(): Promise<PlanConfig> {
  const [rows] = await Promise.all([
    db.select().from(planSettings),
    refreshPricingMode(),
    refreshShareLinkLengths(),
    refreshShortLinkDomainDefaults(),
    refreshAppLimits(),
    refreshFeatureFlags(),
  ]);
  const defaults = defaultPlanConfig();
  const next = { ...defaults };
  for (const row of rows) {
    if (!PLAN_KEYS.includes(row.plan as PlanKey)) continue;
    const plan = row.plan as PlanKey;
    next[plan] = mergeSettings(defaults[plan], row.features, row.limits);
  }
  cachedConfig = next;
  markPlanConfigLoaded();
  return next;
}

export async function savePlanConfig(config: PlanConfig): Promise<PlanConfig> {
  await db.transaction(async (tx) => {
    for (const plan of PLAN_KEYS) {
      const values = {
        plan,
        features: config[plan].features,
        limits: config[plan].limits,
        updatedAt: new Date(),
      };
      await tx
        .insert(planSettings)
        .values(values)
        .onConflictDoUpdate({ target: planSettings.plan, set: values });
    }
  });
  return refreshPlanConfig();
}

export function loadPlanConfig(): void {
  refreshPlanConfig().catch((err) => {
    console.error("Failed to load plan settings:", err);
    setTimeout(loadPlanConfig, PLAN_CONFIG_LOAD_RETRY_MS).unref();
  });
}

export function getPlanConfig(): PlanConfig {
  return cachedConfig;
}

export function toPlanKey(plan: string | null | undefined): PlanKey {
  return PLAN_KEYS.find((key) => key === plan) ?? "free";
}

export function planHasFeature(
  plan: string | undefined,
  feature: PlanFeatureKey,
): boolean {
  const previewPlan = currentPreviewPlan();
  if (previewPlan) return cachedConfig[previewPlan].features[feature];
  if (!isBillingEnabled()) return true;
  return cachedConfig[toPlanKey(plan)].features[feature];
}

export function planLimit(
  plan: string | undefined,
  limit: PlanLimitKey,
): number | null {
  const previewPlan = currentPreviewPlan();
  if (previewPlan) return cachedConfig[previewPlan].limits[limit];
  if (!isBillingEnabled()) return null;
  return cachedConfig[toPlanKey(plan)].limits[limit];
}

export function connectedSorterLimitForPlan(plan: string | undefined): number {
  const limit = planLimit(plan, "connectedSorters");
  return limit == null
    ? MAX_CONNECTED_SORTERS
    : Math.min(limit, MAX_CONNECTED_SORTERS);
}

export async function loadPlanForOrg(
  tx: Transaction | typeof db,
  orgId: string,
): Promise<string | undefined> {
  const previewPlan = currentPreviewPlan();
  if (previewPlan) return previewPlan;
  if (!isBillingEnabled()) return undefined;
  return orgBillingPlanCache.get(
    orgId,
    ORG_BILLING_PLAN_CACHE_VARIANT_KEY,
    async () => {
      const billing = await tx.query.orgBilling.findFirst({
        where: eq(orgBilling.orgId, orgId),
        columns: { plan: true },
      });
      return billing?.plan ?? "free";
    },
  );
}

export async function orgPlanLimit(
  tx: Transaction,
  orgId: string,
  limit: PlanLimitKey,
): Promise<number | null> {
  return planLimit(await loadPlanForOrg(tx, orgId), limit);
}

export async function orgConnectedSorterLimit(
  tx: Transaction,
  orgId: string,
): Promise<number> {
  return connectedSorterLimitForPlan(await loadPlanForOrg(tx, orgId));
}

export async function orgHasFeature(
  tx: Transaction | typeof db,
  orgId: string,
  feature: PlanFeatureKey,
): Promise<boolean> {
  if (!isBillingEnabled() && !currentPreviewPlan()) return true;
  return planHasFeature(await loadPlanForOrg(tx, orgId), feature);
}
