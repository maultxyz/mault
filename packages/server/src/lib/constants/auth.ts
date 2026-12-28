export const IMPERSONATION_ISSUER = "magic-vault-impersonation";
export { MONITOR_LINK_ISSUER, STORAGE_SHARE_LINK_ISSUER } from "@magic-vault/shared";
export const CARD_SHARE_LINK_ISSUER = "magic-vault-card-share-link";
export const SHOP_CATALOG_ISSUER = "magic-vault-shop-catalog";
export const APP_SESSION_LIFETIME_YEARS = 10;
export const APP_SESSION_RENEW_WHEN_YEARS_LEFT = 5;
export const LOCAL_SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
export const LOCAL_SESSION_IDLE_LIFETIME_MS = APP_SESSION_LIFETIME_YEARS * 365 * 24 * 60 * 60 * 1000;
export const APP_SESSION_INVALID_MESSAGE = "A session token is required.";
export const IMPERSONATION_TTL_SECONDS = 60 * 60;
export const NEON_JWT_CLOCK_TOLERANCE_SECONDS = 30;
export const NEON_MANAGEMENT_API_URL = "https://console.neon.tech/api/v2";
export const IMPERSONATION_SESSION_CACHE_TTL_MS = 10_000;
export const IMPERSONATION_SESSION_CACHE_MAX_ENTRIES = 500;
export const ACCOUNT_CHANGES_BLOCKED_WHILE_IMPERSONATING_MESSAGE =
  "Keys, links, members, billing and data deletion can't be changed while impersonating.";
export const IMPERSONATION_VIEW_ONLY_MESSAGE =
  "This impersonation session is view only. Start one that can edit to make changes.";
export const IMPERSONATION_PASSWORD_INVALID_MESSAGE = "That password isn't correct.";
export const IMPERSONATION_PASSWORD_TOO_MANY_ATTEMPTS_MESSAGE =
  "Too many attempts. Wait a few minutes and try again.";
export const IMPERSONATION_PASSWORD_RATE_LIMIT_REQUESTS = 10;
export const IMPERSONATION_PASSWORD_RATE_LIMIT_WINDOW_MS = 15 * 60_000;
export const IMPERSONATION_PASSWORD_RATE_LIMIT_MAX_ENTRIES = 1_000;
export const NEON_PASSWORD_CHECK_TIMEOUT_MS = 10_000;
export const REQUEST_METHODS_WITHOUT_CHANGES: readonly string[] = ["GET", "HEAD", "OPTIONS"];
export const VIEW_ONLY_IMPERSONATION_POST_PATHS: readonly RegExp[] = [
  /^\/admin\/impersonate\/stop$/,
  /^\/business\/cards\/sell-prices$/,
  /^\/business\/pricing-pipeline$/,
  /^\/business\/reprice\/preview$/,
  /^\/collections\/[^/]+\/cards\/stored-count$/,
  /^\/looking-for-list\/matches$/,
  /^\/storage-locations\/pick-list$/,
  /^\/trade-offers\/counter-quote$/,
  /^\/trade-offers\/in-person\/quote$/,
  /^\/trade-offers\/in-person\/given-copies$/,
];
export const MONITOR_LINK_GUEST_NAME = "Guest";
export const DISPLAY_NAME_CACHE_TTL_MS = 5 * 60 * 1000;
export const MAX_TIMER_DELAY_MS = 2_147_483_647;
export const MONITOR_LINK_INVALID_MESSAGE = "This link is invalid or has expired.";
export const LOCAL_AUDIT_EVENTS_LIMIT = 100;
export const SCANNING_BLOCKED_WHILE_IMPERSONATING_MESSAGE =
  "Scanning and sorter hardware are disabled while impersonating.";

export const MONITOR_LINK_GUEST_HIDDEN_KEYS: ReadonlySet<string> = new Set([
  "alternativeMatches",
  "lowConfidenceMatch",
  "isCorrected",
  "isReviewed",
  "autoReviewed",
  "wasCorrected",
  "diagnostics",
  "storageLocation",
  "marketplaceListings",
  "isReadyToList",
]);

export const MONITOR_LINK_GUEST_SESSION_EVENTS: ReadonlySet<string> = new Set([
  "card_added",
  "card_updated",
  "card_removed",
  "cards_removed",
  "cards_cleared",
  "cards_tags_changed",
  "cards_condition_changed",
  "cards_foil_changed",
]);
export const ACCOUNT_DELETION_UNAVAILABLE_RESPONSE = {
  success: false,
  message: "Account deletion is not available.",
} as const;
export const LOCAL_AUTH_INVITE_ONLY_SIGN_UP_ENV = "LOCAL_AUTH_INVITE_ONLY_SIGN_UP";
export const LOCAL_AUTH_SIGN_UP_INVITE_REQUIRED_MESSAGE =
  "This server only accepts new accounts with an invitation. Ask an organization owner to invite this email.";
export const LOCAL_AUTH_CLIENT_SCOPED_RATE_LIMIT_ACTIONS: readonly string[] = ["signin"];
export const LOCAL_AUTH_RATE_LIMIT_PRUNE_EVERY_HITS = 200;
export const LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_MULTIPLIER = 10;
export const LOCAL_AUTH_ACCOUNT_WIDE_RATE_LIMIT_KEY_SUFFIX = "|every-client";
export const LOCAL_AUTH_MAX_OWNED_ORGANIZATIONS_PER_USER = 20;
export const LOCAL_AUTH_OWNED_ORGANIZATION_LIMIT_MESSAGE = `You can own at most ${LOCAL_AUTH_MAX_OWNED_ORGANIZATIONS_PER_USER} organizations. Delete one before creating another.`;
export const LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_KEY_PREFIX = "mault-organisation-create:";
export const LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_REQUESTS = 5;
export const LOCAL_AUTH_ORGANIZATION_CREATE_RATE_LIMIT_WINDOW_MS = 60 * 60_000;
export const LOCAL_AUTH_INVITE_RATE_LIMIT_KEY_PREFIX = "mault-invite-user:";
export const LOCAL_AUTH_INVITE_RATE_LIMIT_REQUESTS = 30;
export const LOCAL_AUTH_INVITE_RATE_LIMIT_WINDOW_MS = 60 * 60_000;
