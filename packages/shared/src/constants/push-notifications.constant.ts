import type { FeatureFlagKey } from "../interfaces/feature-flags.interface";
import type { PushNotificationKind } from "../interfaces/push-notifications.interface";

export const PUSH_NOTIFICATION_KINDS = [
  "tradeOffers",
  "tradeOfferReplies",
  "cardReservations",
  "marketplaceSales",
  "sorterAlerts",
  "autoReprice",
  "priceWarnings",
  "backgroundTasks",
] as const;

export const PUSH_NOTIFICATION_KIND_RELEASE_FLAGS: Partial<Record<PushNotificationKind, FeatureFlagKey>> = {
  autoReprice: "autoRepriceAlerts",
  priceWarnings: "priceWarnings",
  backgroundTasks: "queuedOperations",
};

export const PUSH_NOTIFICATION_PLATFORMS = ["ios", "android"] as const;

export const PUSH_NOTIFICATION_LOCALES = ["en", "de", "fr"] as const;

export const PUSH_NOTIFICATION_TOKEN_MAX_LENGTH = 256;

export const PUSH_NOTIFICATION_ANDROID_CHANNEL_ID = "alerts";
