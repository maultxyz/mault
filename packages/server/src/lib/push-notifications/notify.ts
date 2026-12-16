import {
  PUSH_NOTIFICATION_ANDROID_CHANNEL_ID,
  type FeatureFlagKey,
  type PushNotificationKind,
} from "@magic-vault/shared";
import { and, eq } from "drizzle-orm";
import { authProvider } from "../../auth";
import { db } from "../../db";
import { tradeOffers } from "../../db/schema";
import { findOrgMembership, isPlatformStaff } from "../../middleware/auth";
import { isBusinessManager, loadBusinessSettings } from "../business-access";
import {
  PUSH_NOTIFICATION_PICK_PATH_PREFIX,
  PUSH_NOTIFICATION_RECEIVED_TRADE_OFFER_PATH_PREFIX,
  PUSH_NOTIFICATION_RESERVATIONS_PATH,
  PUSH_NOTIFICATION_SENT_TRADE_OFFER_PATH_PREFIX,
  PUSH_NOTIFICATION_SORTER_ALERTS_PATH,
} from "../constants/push-notifications";
import { isFeatureEnabled } from "../feature-flags";
import type {
  ExpoPushMessage,
  PushDeviceRecipient,
  PushNotificationDelivery,
  PushNotificationEvent,
} from "../interfaces/push-notifications";
import { deletePushDeviceTokens, loadPushDevicesOfUsers } from "./devices";
import { sendExpoPushMessages } from "./expo-push";
import { buildPushNotificationText } from "./messages";
import { selectPushRecipients } from "./recipients";

function runInBackground(work: () => Promise<void>): void {
  void work().catch((error: unknown) => console.error("[push-notifications] Sending failed:", error));
}

async function isFlagOnForUser(key: FeatureFlagKey, orgId: string, userId: string): Promise<boolean> {
  return isFeatureEnabled(key, { orgId, isStaff: await isPlatformStaff(userId) });
}

export function toExpoPushMessages(
  devices: readonly PushDeviceRecipient[],
  delivery: PushNotificationDelivery,
): ExpoPushMessage[] {
  return devices.map((device) => ({
    to: device.token,
    ...buildPushNotificationText(delivery.event, device.locale),
    data: delivery.data,
    sound: "default",
    channelId: PUSH_NOTIFICATION_ANDROID_CHANNEL_ID,
  }));
}

async function deliver(
  devices: readonly PushDeviceRecipient[],
  delivery: PushNotificationDelivery,
): Promise<void> {
  if (devices.length === 0) return;
  const result = await sendExpoPushMessages(toExpoPushMessages(devices, delivery));
  await deletePushDeviceTokens(result.unregisteredTokens);
  if (result.failedRequestCount > 0) {
    console.error(
      `[push-notifications] ${result.failedRequestCount} Expo push request(s) failed for ${delivery.kind}`,
    );
  }
}

async function notifyOrgMembers(
  orgId: string,
  delivery: PushNotificationDelivery,
  { onlyOrderFulfillers }: { onlyOrderFulfillers: boolean },
): Promise<void> {
  const devices = await loadPushDevicesOfUsers(await authProvider.listOrgMemberUserIdsBySeat(orgId));
  if (!devices.some((device) => device.kinds.includes(delivery.kind))) return;
  const membersMayFulfilOrders = onlyOrderFulfillers
    ? (await loadBusinessSettings(db, orgId)).permissions.fulfilOrders
    : true;
  const recipients = await selectPushRecipients(devices, delivery.kind, async (userId) => {
    const membership = await findOrgMembership(userId, orgId);
    if (!membership) return false;
    if (!membersMayFulfilOrders && !isBusinessManager(membership.role)) return false;
    return isFlagOnForUser("pushNotifications", orgId, userId);
  });
  await deliver(recipients, delivery);
}

async function notifyTradeOfferSender(
  orgId: string,
  tradeOfferGuid: string,
  event: (orgName: string) => PushNotificationEvent,
  requiredFlag: FeatureFlagKey | null,
): Promise<void> {
  const [offer] = await db
    .select({ guestUserId: tradeOffers.guestUserId })
    .from(tradeOffers)
    .where(and(eq(tradeOffers.orgId, orgId), eq(tradeOffers.guid, tradeOfferGuid)))
    .limit(1);
  const userId = offer?.guestUserId;
  if (!userId) return;
  const kind: PushNotificationKind = "tradeOfferReplies";
  const recipients = await selectPushRecipients(await loadPushDevicesOfUsers([userId]), kind, async () =>
    (await isFlagOnForUser("pushNotifications", orgId, userId)) &&
    (requiredFlag === null || (await isFlagOnForUser(requiredFlag, orgId, userId))),
  );
  if (recipients.length === 0) return;
  await deliver(recipients, {
    kind,
    event: event(await authProvider.getOrganisationName(orgId)),
    data: { kind, orgId: null, path: `${PUSH_NOTIFICATION_SENT_TRADE_OFFER_PATH_PREFIX}${tradeOfferGuid}` },
  });
}

export function notifyTradeOfferReceived(orgId: string, tradeOfferGuid: string, guestName: string): void {
  runInBackground(() =>
    notifyOrgMembers(
      orgId,
      {
        kind: "tradeOffers",
        event: { type: "tradeOfferReceived", guestName },
        data: {
          kind: "tradeOffers",
          orgId,
          path: `${PUSH_NOTIFICATION_RECEIVED_TRADE_OFFER_PATH_PREFIX}${tradeOfferGuid}`,
        },
      },
      { onlyOrderFulfillers: false },
    ),
  );
}

export function notifyTradeOfferCountered(orgId: string, tradeOfferGuid: string): void {
  runInBackground(() =>
    notifyTradeOfferSender(orgId, tradeOfferGuid, (orgName) => ({ type: "tradeOfferCountered", orgName }), null),
  );
}

export function notifyTradeOfferDeclined(orgId: string, tradeOfferGuid: string): void {
  runInBackground(() =>
    notifyTradeOfferSender(
      orgId,
      tradeOfferGuid,
      (orgName) => ({ type: "tradeOfferDeclined", orgName }),
      "tradeDeclineAlerts",
    ),
  );
}

export function notifyCardReservationRequested(orgId: string, guestName: string, cardCount: number): void {
  runInBackground(() =>
    notifyOrgMembers(
      orgId,
      {
        kind: "cardReservations",
        event: { type: "reservationRequested", guestName, cardCount },
        data: { kind: "cardReservations", orgId, path: PUSH_NOTIFICATION_RESERVATIONS_PATH },
      },
      { onlyOrderFulfillers: true },
    ),
  );
}

export function notifyMarketplaceSales(
  orgId: string,
  picks: readonly { guid: string; name: string }[],
): void {
  if (picks.length === 0) return;
  runInBackground(async () => {
    for (const pick of picks) {
      await notifyOrgMembers(
        orgId,
        {
          kind: "marketplaceSales",
          event: { type: "marketplaceSale", orderName: pick.name },
          data: { kind: "marketplaceSales", orgId, path: `${PUSH_NOTIFICATION_PICK_PATH_PREFIX}${pick.guid}` },
        },
        { onlyOrderFulfillers: true },
      );
    }
  });
}

export function notifySorterAlert(orgId: string, alertTitle: string, sorterName: string | null): void {
  runInBackground(() =>
    notifyOrgMembers(
      orgId,
      {
        kind: "sorterAlerts",
        event: { type: "sorterAlert", alertTitle, sorterName },
        data: { kind: "sorterAlerts", orgId, path: PUSH_NOTIFICATION_SORTER_ALERTS_PATH },
      },
      { onlyOrderFulfillers: false },
    ),
  );
}
