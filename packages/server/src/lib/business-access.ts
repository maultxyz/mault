import {
  basicBusinessPermissions,
  effectiveBusinessPermissions,
  employeeTitleOf,
  toBusinessPermissions,
  toBuylistConfig,
  toEmployeeTitleSettings,
  toSellPriceConfig,
  type BusinessAccess,
  type BusinessPermissionKey,
  type BusinessPermissions,
  type OrgRole,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import type { db, Transaction } from "../db";
import { orgSettings } from "../db/schema";
import { BUSINESS_MANAGER_ROLES } from "./constants/business";
import {
  ORG_BUSINESS_SETTINGS_CACHE_TTL_MS,
  ORG_BUSINESS_SETTINGS_CACHE_VARIANT_KEY,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
} from "./constants/org-settings-read-cache";
import { isFeatureEnabled } from "./feature-flags";
import type { StoredBusinessSettings } from "./interfaces/business";
import { isPlatformStaff } from "../middleware/auth";
import { createOrgReadCache } from "./org-read-cache";
import { orgHasFeature } from "./plan-config";
import { loadOrgPricing } from "./price-source";

const businessSettingsCache = createOrgReadCache<StoredBusinessSettings>(
  "org.businessSettings",
  ORG_BUSINESS_SETTINGS_CACHE_TTL_MS,
  ORG_SETTINGS_READ_CACHE_MAX_ENTRIES,
  0,
  { isUnaffectedByCardWrites: true },
);

export function isBusinessManager(role: OrgRole): boolean {
  return BUSINESS_MANAGER_ROLES.includes(role);
}

export function loadBusinessSettings(
  runner: Transaction | typeof db,
  orgId: string,
): Promise<StoredBusinessSettings> {
  return businessSettingsCache.get(
    orgId,
    ORG_BUSINESS_SETTINGS_CACHE_VARIANT_KEY,
    async () => {
      const row = await runner.query.orgSettings.findFirst({
        where: eq(orgSettings.orgId, orgId),
        columns: { buylistConfig: true, sellConfig: true, businessPermissions: true, employeeTitles: true },
      });
      return {
        buylist: toBuylistConfig(row?.buylistConfig),
        sell: toSellPriceConfig(row?.sellConfig),
        permissions: toBusinessPermissions(row?.businessPermissions),
        employeeTitles: toEmployeeTitleSettings(row?.employeeTitles),
      };
    },
  );
}

export async function isEmployeeTitlesEnabled(orgId: string, userId: string): Promise<boolean> {
  return isFeatureEnabled("employeeTitles", { orgId, isStaff: await isPlatformStaff(userId) });
}

export async function memberPermissionsOf(
  settings: StoredBusinessSettings,
  orgId: string,
  userId: string,
): Promise<BusinessPermissions> {
  const permissions = (await isEmployeeTitlesEnabled(orgId, userId))
    ? (employeeTitleOf(settings.employeeTitles, userId)?.permissions ?? settings.permissions)
    : toBusinessPermissions(basicBusinessPermissions(settings.permissions));
  return effectiveBusinessPermissions(permissions);
}

export async function loadBusinessAccess(
  tx: Transaction,
  orgId: string,
  role: OrgRole,
  userId: string,
): Promise<BusinessAccess> {
  const settings = await loadBusinessSettings(tx, orgId);
  const allowed = await orgHasFeature(tx, orgId, "businessTools");
  const pricing = await loadOrgPricing(tx, orgId);
  const manager = isBusinessManager(role);
  const permissions = manager ? settings.permissions : await memberPermissionsOf(settings, orgId, userId);
  const can = (key: BusinessPermissionKey) =>
    manager || permissions[key];
  return {
    isLocked: !allowed,
    canManageSettings: manager,
    canViewCosts: can("viewCosts"),
    canAcceptIntake: can("acceptIntake"),
    canFulfilOrders: can("fulfilOrders"),
    canViewActivity: can("viewActivity"),
    canOpenIntakes: can("openIntake"),
    canEditCosts: can("editCosts"),
    canCancelIntakes: can("cancelIntake"),
    canSetSellPrices: can("setSellPrices"),
    canManagePricing: can("managePricing"),
    canViewPriceReviews: can("viewActivity") || can("managePricing"),
    canManageListings: can("manageListings"),
    canManageCatalogs: can("manageCatalogs"),
    canCompletePicks: can("completePicks"),
    canCancelPicks: can("cancelPicks"),
    canAssignPicks: can("assignPicks"),
    canManageReservations: can("manageReservations"),
    canViewSales: can("viewSales"),
    canRunSpotChecks: can("runSpotChecks"),
    priceSource: pricing.source,
  };
}

export async function canViewCardCosts(
  tx: Transaction,
  orgId: string,
  role: OrgRole,
  userId: string,
): Promise<boolean> {
  const access = await loadBusinessAccess(tx, orgId, role, userId);
  return !access.isLocked && access.canViewCosts;
}
