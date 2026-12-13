export const MARKETPLACE_STOCK_SYNC_DELAY_MS = 2_000;

export const MARKETPLACE_STOCK_SYNC_BUSY_RETRY_MS = 60_000;

export const MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_TTL_MS = 60_000;

export const MARKETPLACE_STOCK_SYNC_SETTINGS_CACHE_MAX_ENTRIES = 5_000;

export const MARKETPLACE_STOCK_REMOVALS_PER_RUN = 500;

export const MARKETPLACE_STOCK_SYNC_BUSY_ERROR_CODE = "busy";

export const UUID_TEXT_PATTERN = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";

export const MARKETPLACE_STOCK_SYNC_WRITE_PATHS = ["/business/*", "/trade-offers/*", "/card-reservations/*", "/card-holds/*"];
