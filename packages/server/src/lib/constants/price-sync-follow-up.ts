export const PRICE_SYNC_FOLLOW_UP_MAX_ATTEMPTS = 3;
export const PRICE_SYNC_FOLLOW_UP_HEARTBEAT_MS = 60_000;
export const PRICE_SYNC_FOLLOW_UP_STALE_AFTER_MS = 5 * 60_000;
export const PRICES_SYNCED_ARGUMENT = "--follow-up-on-server";
export const PRICES_SYNCED_REQUEST_TIMEOUT_MS = 30_000;
export const PRICES_SYNCED_REQUEST_RETRY_DELAYS_MS = [5_000, 20_000, 60_000] as const;
export const PRICES_SYNCED_INVALID_MESSAGE = "syncedAt must be an ISO time that isn't in the future.";
