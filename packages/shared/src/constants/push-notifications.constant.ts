export const PUSH_NOTIFICATION_KINDS = [
  "tradeOffers",
  "tradeOfferReplies",
  "cardReservations",
  "marketplaceSales",
  "sorterAlerts",
] as const;

export const PUSH_NOTIFICATION_PLATFORMS = ["ios", "android"] as const;

export const PUSH_NOTIFICATION_LOCALES = ["en", "de", "fr"] as const;

export const PUSH_NOTIFICATION_TOKEN_MAX_LENGTH = 256;

export const PUSH_NOTIFICATION_ANDROID_CHANNEL_ID = "alerts";
