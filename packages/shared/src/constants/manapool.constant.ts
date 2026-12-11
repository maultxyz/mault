export const MANAPOOL_MARKETPLACE_KEY = "manapool";

export const MANAPOOL_CONNECTED_APPS_URL = "https://manapool.com/manapool-api";

export const MANAPOOL_SELLER_INVENTORY_URL = "https://manapool.com/seller/inventory";

export const MANAPOOL_APP_CALLBACK_URL = "mault://manapool-callback";

export const MANAPOOL_CONNECT_RESULT_PARAM = "manapool";

export const MANAPOOL_WEB_RETURN_PATH = "/app/settings/integrations";

export const MANAPOOL_CONNECT_RETURN_TARGETS = ["web", "app"] as const;

export const MANAPOOL_CONNECT_RESULTS = ["connected", "declined", "expired", "missingScope", "unavailable"] as const;

export const MANAPOOL_ERROR_CODES = [
  "reconnectNeeded",
  "rateLimited",
  "unavailable",
  "needsUsdPricing",
  "uploadInProgress",
  "ordersNotAllowed",
] as const;

export const MANAPOOL_UPLOAD_SKIP_REASONS = ["notEligible", "noPrice", "noProduct", "unsupportedLanguage"] as const;
