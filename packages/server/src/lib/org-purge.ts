import { eq, inArray, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { ENDED_SUBSCRIPTION_STATUSES } from "@magic-vault/shared";
import { deleteShortLinks } from "./shortener-client";
import { getStripe, isBillingEnabled } from "./stripe";
import { syncOrgBillingFromStripe } from "./stripe-billing-sync";
import {
  cloudflareCustomHostnamesConfigured,
  deleteCloudflareCustomHostname,
} from "./cloudflare-custom-hostnames";
import {
  accuracyChecks,
  autoRepriceAlertViews,
  cardPriceWatches,
  auditLog,
  binHeights,
  binRoutes,
  binSets,
  blockedGuests,
  cardReservations,
  bins,
  cardSales,
  collectionCardStatsDirty,
  collectionCards,
  collections,
  orgCardStats,
  orgCardStatsDirty,
  orgDailyScanUsage,
  deviceAlerts,
  devices,
  feederConfigs,
  foilLightingCalibrationCards,
  fulfilmentOrders,
  shopCatalogs,
  orgCustomDomains,
  orgProfiles,
  tradeOffers,
  lookingForCards,
  shareLinks,
  intakeLots,
  importTemplates,
  presetWorkflows,
  presetWorkflowSteps,
  bulkJobNotices,
  bulkJobs,
  moduleConfigs,
  apiKeyUsageDaily,
  orgApiKeys,
  orgBilling,
  orgInventorySnapshots,
  collectionValueSnapshots,
  orgSettings,
  organizationMembershipGrants,
  selfHostedDailyScanStats,
  statsSyncConnections,
  statsSyncKeys,
  manapoolConnections,
  marketplaceStockRemovals,
  priceSyncFollowUps,
  sandboxOrganizations,
  orgMarketplaces,
  unmatchedCards,
  notificationRules,
  soundClips,
  soundRules,
  ledRules,
  csvExportTemplates,
  orgEvents,
  storageLocations,
  webhookEndpoints,
  webhookEvents,
} from "../db/schema";
import { forgetDiscordGuildOrgs } from "./discord/guild-orgs";
import { purgeOrgContentReports } from "./guest-moderation";
import { forgetLeaderboardOptIns } from "./leaderboard";
import { purgePiHostsOfOrg } from "./pi-hosts";
export class ActiveSubscriptionError extends Error {
  constructor() {
    super(
      "Cancel this organization's subscription in Billing before deleting it.",
    );
  }
}

async function assertNoActiveSubscription(
  tx: Transaction,
  orgId: string,
): Promise<void> {
  const [billing] = await tx
    .select({
      subscriptionId: orgBilling.stripeSubscriptionId,
      status: orgBilling.status,
      cancelAtPeriodEnd: orgBilling.cancelAtPeriodEnd,
    })
    .from(orgBilling)
    .where(eq(orgBilling.orgId, orgId))
    .limit(1);
  if (billing && isActiveSubscription(billing)) {
    throw new ActiveSubscriptionError();
  }
}

function hasRunningSubscription(billing: {
  subscriptionId: string | null;
  status: string | null;
}): boolean {
  return (
    !!billing.subscriptionId &&
    !ENDED_SUBSCRIPTION_STATUSES.some((status) => status === billing.status)
  );
}

function isActiveSubscription(billing: {
  subscriptionId: string | null;
  status: string | null;
  cancelAtPeriodEnd: boolean | null;
}): boolean {
  return hasRunningSubscription(billing) && !billing.cancelAtPeriodEnd;
}

export async function orgIdsWithRunningSubscription(
  orgIds: string[],
): Promise<Set<string>> {
  if (orgIds.length === 0) return new Set();
  const rows = await db
    .select({
      orgId: orgBilling.orgId,
      subscriptionId: orgBilling.stripeSubscriptionId,
      status: orgBilling.status,
    })
    .from(orgBilling)
    .where(inArray(orgBilling.orgId, orgIds));
  return new Set(rows.filter(hasRunningSubscription).map((row) => row.orgId));
}

export async function cancelSubscriptionOfDeletedOrganization(
  orgId: string,
): Promise<void> {
  if (!isBillingEnabled()) return;
  const [billing] = await db
    .select({
      customerId: orgBilling.stripeCustomerId,
      subscriptionId: orgBilling.stripeSubscriptionId,
      status: orgBilling.status,
    })
    .from(orgBilling)
    .where(eq(orgBilling.orgId, orgId))
    .limit(1);
  if (!billing?.customerId || !billing.subscriptionId || !hasRunningSubscription(billing)) return;
  await getStripe().subscriptions.cancel(billing.subscriptionId);
  await syncOrgBillingFromStripe(orgId, billing.customerId);
}

export async function purgeOrgData(
  tx: Transaction,
  orgId: string,
): Promise<void> {
  await assertNoActiveSubscription(tx, orgId);

  await tx.delete(collectionCards).where(eq(collectionCards.orgId, orgId));
  await tx.delete(accuracyChecks).where(eq(accuracyChecks.orgId, orgId));
  await tx.delete(intakeLots).where(eq(intakeLots.orgId, orgId));
  await tx.delete(bulkJobs).where(eq(bulkJobs.orgId, orgId));
  await tx.delete(cardSales).where(eq(cardSales.orgId, orgId));
  await tx.delete(fulfilmentOrders).where(eq(fulfilmentOrders.orgId, orgId));
  await tx.delete(tradeOffers).where(eq(tradeOffers.orgId, orgId));
  await tx.delete(lookingForCards).where(eq(lookingForCards.orgId, orgId));
  await tx.delete(cardReservations).where(eq(cardReservations.orgId, orgId));
  await tx.delete(blockedGuests).where(eq(blockedGuests.orgId, orgId));
  await tx
    .delete(organizationMembershipGrants)
    .where(eq(organizationMembershipGrants.orgId, orgId));
  const purgedShareLinks = await tx
    .delete(shareLinks)
    .where(eq(shareLinks.orgId, orgId))
    .returning({ shortCode: shareLinks.shortCode });
  const purgedCatalogs = await tx
    .delete(shopCatalogs)
    .where(eq(shopCatalogs.orgId, orgId))
    .returning({ shortCode: shopCatalogs.shortCode });
  const purgedStorageLabels = await tx
    .delete(storageLocations)
    .where(eq(storageLocations.orgId, orgId))
    .returning({ shortCode: storageLocations.labelShortCode });
  const purgedCustomDomains = await tx
    .delete(orgCustomDomains)
    .where(eq(orgCustomDomains.orgId, orgId))
    .returning({ providerId: orgCustomDomains.providerId });
  if (purgedCustomDomains.length > 0 && cloudflareCustomHostnamesConfigured()) {
    for (const domain of purgedCustomDomains) {
      await deleteCloudflareCustomHostname(domain.providerId);
    }
  }
  const purgedProfiles = await tx
    .delete(orgProfiles)
    .where(eq(orgProfiles.orgId, orgId))
    .returning({ handle: orgProfiles.handle, isPublished: orgProfiles.isPublished });
  await deleteShortLinks([
    ...[...purgedShareLinks, ...purgedCatalogs, ...purgedStorageLabels].flatMap((row) =>
      row.shortCode ? [row.shortCode] : [],
    ),
    ...purgedProfiles.filter((row) => row.isPublished).map((row) => row.handle),
  ]);
  await tx.delete(auditLog).where(eq(auditLog.orgId, orgId));
  await tx.delete(apiKeyUsageDaily).where(eq(apiKeyUsageDaily.orgId, orgId));
  await tx.delete(orgApiKeys).where(eq(orgApiKeys.orgId, orgId));
  await tx.delete(statsSyncKeys).where(eq(statsSyncKeys.orgId, orgId));
  await purgePiHostsOfOrg(tx, orgId);
  await tx.delete(webhookEvents).where(eq(webhookEvents.orgId, orgId));
  await tx.delete(webhookEndpoints).where(eq(webhookEndpoints.orgId, orgId));
  await tx.delete(unmatchedCards).where(eq(unmatchedCards.orgId, orgId));
  await tx.delete(soundRules).where(eq(soundRules.orgId, orgId));
  await tx.delete(ledRules).where(eq(ledRules.orgId, orgId));
  await tx.delete(csvExportTemplates).where(eq(csvExportTemplates.orgId, orgId));
  await tx.delete(orgEvents).where(eq(orgEvents.orgId, orgId));
  await tx
    .delete(notificationRules)
    .where(eq(notificationRules.orgId, orgId));
  await tx.delete(soundClips).where(eq(soundClips.orgId, orgId));
  await tx.execute(sql`
    DELETE FROM ${collectionCardStatsDirty}
    WHERE ${collectionCardStatsDirty.collectionId} IN (
      SELECT ${collections.id} FROM ${collections} WHERE ${collections.orgId} = ${orgId}
    )
  `);
  await tx.delete(collections).where(eq(collections.orgId, orgId));
  await tx.delete(orgCardStats).where(eq(orgCardStats.orgId, orgId));
  await tx.delete(orgCardStatsDirty).where(eq(orgCardStatsDirty.orgId, orgId));
  await tx.delete(orgDailyScanUsage).where(eq(orgDailyScanUsage.orgId, orgId));

  await tx.delete(presetWorkflowSteps).where(eq(presetWorkflowSteps.orgId, orgId));
  await tx.delete(presetWorkflows).where(eq(presetWorkflows.orgId, orgId));
  await tx.delete(importTemplates).where(eq(importTemplates.orgId, orgId));
  await tx.delete(bins).where(eq(bins.orgId, orgId));
  await tx.delete(binSets).where(eq(binSets.orgId, orgId));

  await tx.delete(binRoutes).where(eq(binRoutes.orgId, orgId));
  await tx.delete(binHeights).where(eq(binHeights.orgId, orgId));
  await tx.delete(moduleConfigs).where(eq(moduleConfigs.orgId, orgId));
  await tx.delete(feederConfigs).where(eq(feederConfigs.orgId, orgId));
  await tx
    .delete(foilLightingCalibrationCards)
    .where(eq(foilLightingCalibrationCards.orgId, orgId));
  await tx.delete(devices).where(eq(devices.orgId, orgId));

  await tx.delete(orgSettings).where(eq(orgSettings.orgId, orgId));
}

export async function purgeOrgServerData(orgId: string, tx: Transaction | typeof db = db): Promise<void> {
  await tx.delete(orgBilling).where(eq(orgBilling.orgId, orgId));
  await tx.delete(deviceAlerts).where(eq(deviceAlerts.orgId, orgId));
  await tx
    .delete(orgInventorySnapshots)
    .where(eq(orgInventorySnapshots.orgId, orgId));
  await tx
    .delete(collectionValueSnapshots)
    .where(eq(collectionValueSnapshots.orgId, orgId));
  await tx
    .delete(selfHostedDailyScanStats)
    .where(eq(selfHostedDailyScanStats.orgId, orgId));
  await tx
    .delete(statsSyncConnections)
    .where(eq(statsSyncConnections.orgId, orgId));
  await tx
    .delete(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId));
  await tx.delete(marketplaceStockRemovals).where(eq(marketplaceStockRemovals.orgId, orgId));
  await tx.delete(orgMarketplaces).where(eq(orgMarketplaces.orgId, orgId));
  await tx.delete(autoRepriceAlertViews).where(eq(autoRepriceAlertViews.orgId, orgId));
  await tx.delete(bulkJobNotices).where(eq(bulkJobNotices.orgId, orgId));
  await tx.delete(priceSyncFollowUps).where(eq(priceSyncFollowUps.orgId, orgId));
  await tx.delete(cardPriceWatches).where(eq(cardPriceWatches.orgId, orgId));
  await tx.delete(sandboxOrganizations).where(eq(sandboxOrganizations.orgId, orgId));
  await purgeOrgContentReports(orgId, tx);
  forgetDiscordGuildOrgs();
  forgetLeaderboardOptIns();
}
