import { and, eq } from "drizzle-orm";
import { authProvider } from "../auth";
import { db } from "../db";
import { organizationMembershipGrants } from "../db/schema";
import {
  NEW_ORGANIZATION_PLAN,
  ORGANIZATION_MEMBERSHIP_GRANT_CACHE_MAX_ENTRIES,
  ORGANIZATION_MEMBERSHIP_LOCK_CACHE_MAX_ENTRIES,
} from "./constants/organization-membership-limit";
import { AUTH_LOOKUP_CACHE_TTL_MS } from "./constants/timing";
import { registerMapCache } from "./cache-registry";
import { isFeatureEnabled } from "./feature-flags";
import type {
  OrganizationMembershipLockResult,
  OrganizationMembershipUsage,
} from "./interfaces/organization-membership-limit";
import { createKeyedCache } from "./keyed-cache";
import { lockedOrganizationMembershipLimit } from "./organization-membership-order";
import { loadPlanForOrg, planLimit } from "./plan-config";
import { currentPreviewPlan } from "./plan-preview";
import { isBillingEnabled } from "./stripe";

const grantedMembershipKeys = new Map<string, true>();
registerMapCache("org.membershipGrants", grantedMembershipKeys);

const lockCache = createKeyedCache<OrganizationMembershipLockResult>(
  "org.membershipLimitLocks",
  AUTH_LOOKUP_CACHE_TTL_MS,
  ORGANIZATION_MEMBERSHIP_LOCK_CACHE_MAX_ENTRIES,
);

function membershipKey(userId: string, orgId: string): string {
  return `${userId}\u0000${orgId}`;
}

function rememberGrant(key: string): void {
  if (grantedMembershipKeys.size >= ORGANIZATION_MEMBERSHIP_GRANT_CACHE_MAX_ENTRIES) {
    grantedMembershipKeys.clear();
  }
  grantedMembershipKeys.set(key, true);
}

function appliesMembershipLimit(): boolean {
  return isBillingEnabled() && !currentPreviewPlan();
}

async function organizationLimitOf(orgId: string): Promise<number | null> {
  return planLimit(await loadPlanForOrg(db, orgId), "organizations");
}

async function organizationLimitsOf(
  orgIds: readonly string[],
): Promise<Map<string, number | null>> {
  const limits = new Map<string, number | null>();
  for (const orgId of orgIds) limits.set(orgId, await organizationLimitOf(orgId));
  return limits;
}

async function grantMembership(userId: string, orgId: string): Promise<void> {
  await db
    .insert(organizationMembershipGrants)
    .values({ userId, orgId })
    .onConflictDoNothing();
  rememberGrant(membershipKey(userId, orgId));
}

async function hasStoredGrant(userId: string, orgId: string): Promise<boolean> {
  const [grant] = await db
    .select({ userId: organizationMembershipGrants.userId })
    .from(organizationMembershipGrants)
    .where(
      and(
        eq(organizationMembershipGrants.userId, userId),
        eq(organizationMembershipGrants.orgId, orgId),
      ),
    )
    .limit(1);
  return !!grant;
}

async function readMembershipLock(
  userId: string,
  orgId: string,
  isStaff: boolean,
): Promise<number | null> {
  const limit = await organizationLimitOf(orgId);
  if (
    limit == null ||
    !isFeatureEnabled("organizationMembershipLimit", { orgId, isStaff })
  ) {
    await grantMembership(userId, orgId);
    return null;
  }
  if (await hasStoredGrant(userId, orgId)) {
    rememberGrant(membershipKey(userId, orgId));
    return null;
  }
  const orgIdsByJoinDate =
    await authProvider.listUserOrganisationIdsByJoinDate(userId);
  const limits = await organizationLimitsOf(orgIdsByJoinDate);
  limits.set(orgId, limit);
  return lockedOrganizationMembershipLimit(
    orgId,
    orgIdsByJoinDate,
    (candidateOrgId) => limits.get(candidateOrgId) ?? null,
  );
}

export async function findOrganizationMembershipLock(
  orgId: string,
  userId: string,
  isStaff: boolean,
): Promise<number | null> {
  if (!appliesMembershipLimit()) return null;
  const key = membershipKey(userId, orgId);
  if (grantedMembershipKeys.has(key)) return null;
  const { lockedLimit } = await lockCache.get(key, async () => ({
    lockedLimit: await readMembershipLock(userId, orgId, isStaff),
  }));
  return lockedLimit;
}

export async function loadOrganizationMembershipUsage(
  userId: string,
  orgId: string,
  isStaff: boolean,
): Promise<OrganizationMembershipUsage | null> {
  if (
    !isBillingEnabled() ||
    !isFeatureEnabled("organizationMembershipLimit", { orgId, isStaff })
  ) {
    return null;
  }
  const orgIds = await authProvider.listUserOrganisationIdsByJoinDate(userId);
  const limits = await organizationLimitsOf(orgIds);
  const limitedOrganizationCount = [...limits.values()].filter(
    (limit) => limit != null,
  ).length;
  const newOrganizationLimit = planLimit(NEW_ORGANIZATION_PLAN, "organizations");
  return {
    limitedOrganizationCount,
    newOrganizationStartsLocked:
      newOrganizationLimit != null &&
      limitedOrganizationCount >= newOrganizationLimit,
  };
}

export function organizationMembershipLimitMessage(limit: number): string {
  return `You can be in ${limit} organization${limit === 1 ? "" : "s"} outside the Business plan. This one stays locked for you until it moves to Business.`;
}
