import type { OrgRole } from "@magic-vault/shared";


export const DISCORD_LINK_CODE_LENGTH = 8;
export const LINKED_ACCOUNT_ROLE_KEY = "linked-account";
export const DISCORD_GUILD_FETCH_TIMEOUT_MS = 5000;
export const NOTIFICATION_RULE_FOOTER_PREFIX = "Notification rule: ";
export const DISCORD_CHANNEL_EDITOR_ROLES: OrgRole[] = ["owner", "admin"];
export const SCAN_NOTIFICATION_CONCURRENCY = 2;
export const SCAN_NOTIFICATION_QUEUE_LIMIT = 200;

export const DISCORD_TEST_EMBEDS: Record<string, { title: string; description: string }> = {
  "sorter-error": {
    title: "Mault: Sorter Error [TEST]",
    description:
      "**Card:** Lightning Bolt\n**Bin:** 3\n**Error:** No response from the device in time.",
  },
  "feeder-empty": {
    title: "Mault: Feeder Empty [TEST]",
    description:
      "No cards remaining in the hopper. Add more cards to continue.",
  },
  "card-jam": {
    title: "Mault: Card Jam Detected [TEST]",
    description:
      "Card stuck at module 2 (heading to bin 5). Check the sorter and resume.",
  },
  "card-search-error": {
    title: "Mault: Card Search Error [TEST]",
    description: "A database error occurred while searching for a card.",
  },
  "sync-failure": {
    title: "Mault: Sync Failed [TEST]",
    description:
      "The card database sync job encountered a fatal error.\n\n**Error:** Scryfall catalog fetch failed: 503",
  },
};

export const PRICE_SYNC_EMBED_COLORS = {
  success: 0x57f287,
  partial: 0xfee75c,
  failed: 0xed4245,
} as const;
export const DISCORD_SELECT_MENU_MAX_OPTIONS = 25;
export const BOT_SHOWCASE_KINDS = ["collection", "storage"] as const;
export const BOT_SHOWCASE_TOP_CARD_COUNT = 5;

export const TRADE_OFFER_EMBED_COLOR = 0x57f287;
export const FEATURE_HIGHLIGHT_EMBED_COLOR = 0x5865f2;
export const FEATURE_HIGHLIGHT_EMBED_FOOTER = "What's new in Mault";
export const FEATURE_HIGHLIGHT_WEB_PATH = "/app/whats-new";
export const FEATURE_HIGHLIGHT_ATTACHMENT_BASE_NAME = "highlight";
export const DISCORD_EMBED_DESCRIPTION_MAX_LENGTH = 4096;
export const DISCORD_MESSAGE_EMBEDS_MAX_TEXT_LENGTH = 6000;
export const DISCORD_MESSAGE_ATTACHMENTS_MAX_BYTES = 10 * 1024 * 1024;
export const CUSTOMER_STATUS_MESSAGE_LINES_MAX = 10;
export const CUSTOMER_STATUS_MESSAGE_FIELD_MAX_LENGTH = 1024;
export const CUSTOMER_STATUS_MESSAGE_DESCRIPTION_MAX_LENGTH = 4096;
export const CUSTOMER_STATUS_MESSAGE_SHOP_FALLBACK_NAME = "the shop";
export const CUSTOMER_STATUS_MESSAGE_UNKNOWN_NAME = "Unknown";
export const TRADE_OFFER_REVIEW_WEB_PATH = "/app/trades";
export const BOT_LOOKUP_CACHE_TTL_MS = 60_000;
export const BOT_STATS_CACHE_TTL_MS = 120_000;
export const BOT_CACHE_MAX_ENTRIES = 1_000;
export const SCAN_NOTIFICATION_IMAGE_CARD_WIDTH = 630;
export const SCAN_NOTIFICATION_IMAGE_GAP = 16;
export const SCAN_NOTIFICATION_IMAGE_JPEG_QUALITY = 85;
export const CUSTOMER_LIST_EMBED_ENTRIES_MAX = 10;
export const CUSTOMER_LIST_EMBED_CARD_PREVIEW_MAX = 3;
export const DISCORD_TEST_NOTIFICATION_RATE_LIMIT_REQUESTS = 5;
export const DISCORD_TEST_NOTIFICATION_RATE_LIMIT_WINDOW_MS = 60_000;
export const DISCORD_TEST_NOTIFICATION_RATE_LIMIT_MAX_ENTRIES = 10_000;
