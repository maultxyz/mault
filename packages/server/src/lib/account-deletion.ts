import type { AccountDeletionPlan } from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { authProvider } from "../auth";
import { authQuery, db } from "../db";
import {
  cardReservations,
  customerStatusMessages,
  discordUserLinks,
  featureHighlightViews,
  orgBilling,
  tradeOffers,
} from "../db/schema";
import { isFeatureEnabled } from "./feature-flags";
import { forgetGuestModerationUser } from "./guest-moderation";
import {
  isActiveSubscription,
  orgIdsWithActiveSubscription,
  purgeOrgData,
  purgeOrgServerData,
} from "./org-purge";
import { invalidateOrgReadCaches } from "./org-read-cache";
import { deleteScanImagePrefix, orgScanImagePrefix } from "./scan-images";
import { detachOrgScanStats } from "./scan-stats";
import { getStripe, isBillingEnabled } from "./stripe";
import { syncOrgBillingFromStripe } from "./stripe-billing-sync";

export async function loadAccountDeletionPlan(
  userId: string,
  isStaff: boolean,
): Promise<AccountDeletionPlan | null> {
  const support = authProvider.accountDeletion;
  if (!support?.isConfigured()) return null;
  const memberships = await support.listMemberships(userId);
  const isEnabled =
    isFeatureEnabled("accountDeletion", { orgId: null, isStaff }) ||
    memberships.some((membership) =>
      isFeatureEnabled("accountDeletion", { orgId: membership.id, isStaff }),
    );
  if (!isEnabled) return null;
  const activeSubscriptionOrgIds = await orgIdsWithActiveSubscription(
    memberships.map((membership) => membership.id),
  );
  return {
    organizations: memberships.map((membership) => ({
      id: membership.id,
      name: membership.name,
      role: membership.role,
      otherMemberCount: membership.otherMemberCount,
      isDeletedWithAccount:
        membership.role === "owner" && membership.otherOwnerCount === 0,
      hasActiveSubscription: activeSubscriptionOrgIds.has(membership.id),
    })),
  };
}

async function cancelSubscriptionOfOrganizationDeletedWithAccount(
  orgId: string,
): Promise<void> {
  if (!isBillingEnabled()) return;
  const [billing] = await db
    .select({
      customerId: orgBilling.stripeCustomerId,
      subscriptionId: orgBilling.stripeSubscriptionId,
      status: orgBilling.status,
      cancelAtPeriodEnd: orgBilling.cancelAtPeriodEnd,
    })
    .from(orgBilling)
    .where(eq(orgBilling.orgId, orgId))
    .limit(1);
  if (!billing?.customerId || !billing.subscriptionId || !isActiveSubscription(billing)) return;
  await getStripe().subscriptions.cancel(billing.subscriptionId);
  await syncOrgBillingFromStripe(orgId, billing.customerId);
}

export async function purgeOrganizationOwnedOnlyByUser(
  userId: string,
  orgId: string,
): Promise<void> {
  await cancelSubscriptionOfOrganizationDeletedWithAccount(orgId);
  await authQuery(
    JSON.stringify({ sub: userId, role: "authenticated", org_id: orgId }),
    (tx) => purgeOrgData(tx, orgId),
  );
  await purgeOrgServerData(orgId);
  await detachOrgScanStats(orgId);
  deleteScanImagePrefix(orgScanImagePrefix(orgId));
  invalidateOrgReadCaches(orgId);
}

export async function deleteUserAccount(userId: string): Promise<void> {
  await db.delete(discordUserLinks).where(eq(discordUserLinks.userId, userId));
  await db
    .delete(customerStatusMessages)
    .where(eq(customerStatusMessages.userId, userId));
  await db
    .delete(featureHighlightViews)
    .where(eq(featureHighlightViews.userId, userId));
  await db
    .update(tradeOffers)
    .set({ guestUserId: null })
    .where(eq(tradeOffers.guestUserId, userId));
  await db
    .update(cardReservations)
    .set({ guestUserId: null })
    .where(eq(cardReservations.guestUserId, userId));
  await forgetGuestModerationUser(userId);
  await authProvider.accountDeletion!.deleteUser(userId);
}
