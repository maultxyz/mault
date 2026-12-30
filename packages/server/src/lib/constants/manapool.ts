import type { CardCondition, OrgRole } from "@magic-vault/shared";
import type { ManapoolProductIdKind } from "../interfaces/manapool";

export const MANAPOOL_API_BASE_URL = "https://manapool.com/api/v1";
export const MANAPOOL_PRICES_SINGLES_URL = `${MANAPOOL_API_BASE_URL}/prices/singles`;
export const MANAPOOL_AUTHORIZE_URL = "https://auth.manapool.com/oauth2/auth";
export const MANAPOOL_TOKEN_URL = "https://auth.manapool.com/oauth2/token";
export const MANAPOOL_REVOKE_URL = "https://auth.manapool.com/oauth2/revoke";
export const MANAPOOL_CALLBACK_PATH = "/manapool/callback";
export const MANAPOOL_SCOPES = ["inventory:read", "inventory:write", "orders:read", "offline_access"] as const;
export const MANAPOOL_REQUIRED_SCOPE = "inventory:write";
export const MANAPOOL_ORDERS_SCOPE = "orders:read";
export const MANAPOOL_ORDER_WEBHOOK_PATH = "/manapool/webhooks";
export const MANAPOOL_ORDER_WEBHOOK_TOPIC = "order_created";
export const MANAPOOL_WEBHOOK_EVENT_HEADER = "X-ManaPool-Event";
export const MANAPOOL_WEBHOOK_TIMESTAMP_HEADER = "X-ManaPool-Timestamp";
export const MANAPOOL_WEBHOOK_SIGNATURE_HEADER = "X-ManaPool-Signature";
export const MANAPOOL_WEBHOOK_TEST_HEADER = "X-ManaPool-Test";
export const MANAPOOL_WEBHOOK_VERIFICATION_EVENT = "verification";
export const MANAPOOL_WEBHOOK_MAX_AGE_SECONDS = 5 * 60;
export const MANAPOOL_WEBHOOK_MAX_BODY_BYTES = 1024 * 1024;
export const MANAPOOL_WEBHOOK_SIGNATURE_VERSION = "v1";
export const MANAPOOL_ORDER_PAGE_LIMIT = 100;
export const MANAPOOL_ORDER_NAME_PREFIX = "Mana Pool";
export const MANAPOOL_ORDER_SOURCE = "manapool";
export const MANAPOOL_CONDITIONS: Readonly<Record<string, CardCondition>> = {
  NM: "NM",
  LP: "LP",
  MP: "MP",
  HP: "HP",
  DMG: "DMG",
};
export const MANAPOOL_AUTHORIZATION_TTL_MS = 10 * 60 * 1000;
export const MANAPOOL_ACCESS_TOKEN_REFRESH_MARGIN_MS = 60 * 1000;
export const MANAPOOL_REFRESH_TOKEN_LIFETIME_DAYS = 90;
export const MANAPOOL_REQUEST_TIMEOUT_MS = 30_000;
export const MANAPOOL_INVENTORY_UPDATE_MAX_ITEMS = 2000;
export const MANAPOOL_INVENTORY_PAGE_LIMIT = 10_000;
export const MANAPOOL_MIN_PRICE_CENTS = 1;
export const MANAPOOL_MAX_QUANTITY = 99_999;
export const MANAPOOL_GAME_KEY = "mtg";
export const MANAPOOL_LISTING_CURRENCY = "USD";
export const MANAPOOL_SINGLE_PRODUCT_TYPE = "mtg_single";
export const MANAPOOL_ENGLISH_LANGUAGE = "en";
export const MANAPOOL_MANAGER_ROLES: OrgRole[] = ["owner", "admin"];
export const MANAPOOL_TCGPLAYER_ID_PATTERN = /^[1-9]\d{0,9}$/;
export const MANAPOOL_REVOKED_TOKEN_ERRORS = ["connection_revoked", "integration_disabled"];

export const MANAPOOL_LANGUAGE_IDS: Readonly<Record<string, string>> = {
  en: "EN",
  ja: "JA",
  fr: "FR",
  it: "IT",
  de: "DE",
  es: "ES",
  pt: "PT",
  ru: "RU",
  ko: "KO",
  zhs: "CS",
  zht: "CT",
  ph: "PH",
  he: "HE",
  la: "LA",
  grc: "EL",
  ar: "AR",
  sa: "SA",
  qya: "QYA",
};

export const MANAPOOL_UNAVAILABLE_MESSAGE = "Mana Pool uploads are not available for this organization.";
export const MANAPOOL_INVALID_UPLOAD_MESSAGE = "Choose the cards to upload.";
export const MANAPOOL_INVALID_REMOVAL_MESSAGE = "Choose the cards to remove from Mana Pool.";
export const MANAPOOL_NOT_CONFIGURED_MESSAGE = "This server has no Mana Pool app configured.";
export const MANAPOOL_MANAGERS_ONLY_MESSAGE = "Only organization owners and admins can manage Mana Pool.";
export const MANAPOOL_NOT_CONNECTED_MESSAGE = "Link a Mana Pool account first.";
export const MANAPOOL_UNTAG_FAILED_MESSAGE =
  "Couldn't remove these cards from Mana Pool, so they stay tagged Listed on Mana Pool. Try again in a moment.";

export const MANAPOOL_PRODUCT_ID_KINDS: ManapoolProductIdKind[] = ["tcgplayer_id", "scryfall_id"];
