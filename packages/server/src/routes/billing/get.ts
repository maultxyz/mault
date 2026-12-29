import {
  billingShareLinkLengths,
  LEGACY_BUSINESS_PLAN,
  LEGACY_BUSINESS_REPORTED_PLAN,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authReadQuery } from "../../db";
import { loadBillingOverview } from "../../lib/billing-overview";
import { hasUnlimitedCollections } from "../../lib/collection-limit";
import { loadMemberSeats, memberLimitForPlan } from "../../lib/member-seat-limit";
import { loadOrganizationMembershipUsage } from "../../lib/organization-membership-limit";
import {
  planHasFeature,
  toPlanKey,
  connectedSorterLimitForPlan,
  planLimit,
} from "../../lib/plan-config";
import { currentPreviewPlan } from "../../lib/plan-preview";
import { isLegacyPricingActive } from "../../lib/pricing-mode";
import { getShareLinkLengths } from "../../lib/share-link-lengths";
import { billingShortLinkDomains } from "../../lib/short-link-domains";
import { featureFlagsWithDataSections, getDataSections } from "../../lib/data-sections";
import {
  getStoredShowsMatchConfidence,
  matchConfidenceSettingIsReleased,
} from "../../lib/match-confidence";
import { getVisionWork, visionWorkSettingsAreReleased } from "../../lib/vision-work";
import { isFeatureEnabled, resolvedFeatureFlags } from "../../lib/feature-flags";
import { dailyScanLimitForPlan } from "../../lib/scan-usage";
import { findPlanForPriceId, getPaidPlanPrices } from "../../lib/stripe";
import { isPlatformStaff, requireAuth, requireOrgWhileMembershipLocked, type AppEnv } from "../../middleware/auth";

async function loadBillingReads(jwtClaims: string, userId: string, orgId: string) {
  const memberSeats = await loadMemberSeats(orgId);
  const isStaff = await isPlatformStaff(userId);
  const organizationMembershipUsage = await loadOrganizationMembershipUsage(userId, orgId, isStaff);
  const overview = await authReadQuery(jwtClaims, (tx) => loadBillingOverview(tx, orgId));
  return { organizationMembershipUsage, memberCount: memberSeats.seatedUserIds.length, isStaff, overview };
}

export const getBillingRoute = new Hono<AppEnv>().get(
  "/",
  requireAuth,
  requireOrgWhileMembershipLocked,
  async (c) => {
    const orgId = c.get("orgId");
    const [planPrices, { organizationMembershipUsage, memberCount, isStaff, overview }] =
      await Promise.all([
        getPaidPlanPrices(),
        loadBillingReads(c.get("jwtClaims"), c.get("userId"), orgId),
      ]);
    const { billing } = overview;
    const shortLinkDomains = billingShortLinkDomains({ orgId, isStaff });
    const previewPlan = currentPreviewPlan();
    const plan = previewPlan ?? toPlanKey(billing?.plan);
    return c.json({
      success: true,
      message: "Loaded.",
      data: {
        plan:
          plan === LEGACY_BUSINESS_PLAN
            ? LEGACY_BUSINESS_REPORTED_PLAN
            : plan,
        isLegacyPlan:
          plan === LEGACY_BUSINESS_PLAN && !isLegacyPricingActive(),
        isPlanPreview: !!previewPlan,
        status: billing?.status ?? null,
        cancelAtPeriodEnd: billing?.cancelAtPeriodEnd ?? false,
        currentPeriodEnd: billing?.currentPeriodEnd ?? null,
        interval:
          plan === "free"
            ? null
            : (findPlanForPriceId(billing?.stripePriceId)?.interval ?? null),
        prices: planPrices.business,
        planPrices,
        cardsScannedToday: overview.scansToday,
        cardsScannedThisMonth: overview.scansThisMonth,
        dailyLimit: dailyScanLimitForPlan(plan),
        ...(organizationMembershipUsage
          ? {
              maxOrganizations: planLimit(plan, "organizations"),
              ...organizationMembershipUsage,
            }
          : {}),
        maxMembersPerOrg: memberLimitForPlan(plan),
        memberCount,
        maxConnectedSorters: connectedSorterLimitForPlan(plan),
        maxSoundRules: planLimit(plan, "soundRules"),
        soundRuleCount: overview.soundRuleCount,
        ...(isFeatureEnabled("ledRules", { orgId, isStaff })
          ? { maxLedRules: planLimit(plan, "ledRules"), ledRuleCount: overview.ledRuleCount }
          : {}),
        maxNotificationRules: planLimit(plan, "notificationRules"),
        notificationRuleCount: overview.notificationRuleCount,
        maxCollections: hasUnlimitedCollections(isStaff) ? null : planLimit(plan, "collections"),
        collectionCount: overview.collectionCount,
        chaosSort: planHasFeature(plan, "chaosSort"),
        ...(isFeatureEnabled("orderSort", { orgId, isStaff })
          ? { orderSort: planHasFeature(plan, "orderSort") }
          : {}),
        repacks: planHasFeature(plan, "repacks"),
        customSounds: planHasFeature(plan, "customSounds"),
        fleetHealth: planHasFeature(plan, "fleetHealth"),
        storage: planHasFeature(plan, "storage"),
        storageLocationCount: overview.storageLocationCount,
        apiAccess: planHasFeature(plan, "apiAccess"),
        businessTools: planHasFeature(plan, "businessTools"),
        reviewAutoCheck: planHasFeature(plan, "reviewAutoCheck"),
        longShareLinks: planHasFeature(plan, "longShareLinks"),
        ...(isFeatureEnabled("fullResolutionScanPhotos", { orgId, isStaff })
          ? { fullResolutionScanPhotos: planHasFeature(plan, "fullResolutionScanPhotos") }
          : {}),
        ...(isFeatureEnabled("customCsvExports", { orgId, isStaff })
          ? { customCsvExports: planHasFeature(plan, "customCsvExports") }
          : {}),
        ...(isFeatureEnabled("scanPhotoZips", { orgId, isStaff })
          ? { scanPhotoZips: planHasFeature(plan, "scanPhotoZips") }
          : {}),
        shareLinkLengths: billingShareLinkLengths(getShareLinkLengths()),
        ...(shortLinkDomains ? { shortLinkDomains } : {}),
        featureFlags: featureFlagsWithDataSections(resolvedFeatureFlags({ orgId, isStaff })),
        dataSections: getDataSections(),
        ...(visionWorkSettingsAreReleased()
          ? { visionWork: getVisionWork() }
          : {}),
        ...(matchConfidenceSettingIsReleased()
          ? { showsMatchConfidence: getStoredShowsMatchConfidence() }
          : {}),
      },
    });
  },
);
