export const APP_BOOTSTRAP_PATH = "/app-bootstrap";
export const APP_BOOTSTRAP_USABLE_FOR_MS = 5_000;
export const PENDING_TRADE_OFFERS_PATH = "/trade-offers?status=pending";
export const ACTIVE_CARD_RESERVATIONS_PATH = "/business/reservations?view=active";
export const APP_BOOTSTRAP_RESOURCE_PATHS: ReadonlySet<string> = new Set([
  "/feature-flags",
  "/org-settings",
  "/devices",
  "/bins",
  "/preset-workflows",
  "/storage-locations",
  PENDING_TRADE_OFFERS_PATH,
  "/business/settings",
  "/business/intake/open",
  ACTIVE_CARD_RESERVATIONS_PATH,
  "/billing",
  "/collections",
]);
export const APP_BOOTSTRAP_DEVICE_RESOURCES = ["feeder", "modules", "bin-heights", "bin-routes"] as const;
