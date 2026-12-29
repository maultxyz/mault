import { TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS } from "../../../shared/src/constants/tcgplayer-listings.constant";

declare const MAULT_URL_AT_BUILD: string | undefined;

export const MAULT_URL = typeof MAULT_URL_AT_BUILD === "string" ? MAULT_URL_AT_BUILD : "https://mault.xyz";
export const MAULT_API_PATH = "/api/v1";
export const MAULT_API_KEY_SETTINGS_PATH = "/app/settings/integrations";
export const MAULT_PRICING_SETTINGS_PATH = "/app/orders/pricing?tab=selling";
export const TCGPLAYER_ORIGIN = "https://store.tcgplayer.com";
export const TCGPLAYER_PRICING_URL = "https://store.tcgplayer.com/admin/pricing";
export const TCGPLAYER_INVENTORY_URL = "https://store.tcgplayer.com/admin/product/catalog";
export { TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX } from "../../../shared/src/constants/tcgplayer-listings.constant";
export const TCGPLAYER_CSV_FILENAME_PREFIX = "mault-tcgplayer";
export const PREVIEW_ROW_LIMIT = 25;
export const ALL_COLLECTIONS_OPTION = "";
export const CSV_MIME_TYPE = "text/csv";
export const BANNER_HOST_ID = "mault-tcgplayer-banner";
export const BANNER_ANNOUNCER_ID = "mault-tcgplayer-banner-announcer";
export const AUTOFILL_HIGHLIGHT_OUTLINE = "3px solid #6265f0";

export const STORAGE_KEYS = {
  connection: "connection",
  pendingSync: "pendingSync",
  handListing: "handListing",
  listingsCache: "listingsCache",
  collections: "collections",
  collection: "collection",
  mode: "mode",
  listingMethod: "listingMethod",
  sellerLevel: "sellerLevel",
  panelCollapsed: "panelCollapsed",
  panelCache: "panelCache",
} as const;

export const TCGPLAYER_CSV_IMPORT_MIN_SELLER_LEVEL = 4;
export const RECENTLY_LISTED_TIMEOUT_MS = 4_000;
export const PANEL_LOGO_PATH = "icons/icon-192.png";
export const PANEL_PAGE_CLEARANCE_PX = 28;
export const STATUS_TONE_ICONS = { info: "i", success: "✓", error: "!" } as const;

export const MESSAGE_TYPES = {
  attachCsv: "mault:attach-csv",
  markListed: "mault:mark-listed",
  discardPendingSync: "mault:discard-pending-sync",
  markHandListingItemListed: "mault:mark-hand-listing-item-listed",
  loadRecentlyListed: "mault:load-recently-listed",
  loadShortcuts: "mault:load-shortcuts",
  runCommand: "mault:run-command",
} as const;

export const PANEL_COMMANDS = {
  primaryAction: "primary-action",
  skipCard: "skip-card",
  togglePanel: "toggle-panel",
  toggleAuto: "toggle-auto",
} as const;

export const AUTOFILL_ROW_SELECTOR = 'tr, [role="row"]';
export const AUTOFILL_CELL_SELECTOR = 'td, th, [role="cell"], [role="gridcell"], [role="columnheader"]';
export const AUTOFILL_INPUT_SELECTOR =
  'input:is(:not([type]), [type="text"], [type="number"], [type="tel"], [type="search"]):not([disabled]):not([readonly])';
export const AUTOFILL_PRICE_FIELD_PATTERN = /price/i;
export const AUTOFILL_QUANTITY_FIELD_PATTERN = /qty|quantity/i;
export const AUTOFILL_ADD_QUANTITY_FIELD_PATTERN = /add/i;
export const LISTING_LIMIT_WINDOW_MS = TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS * 60 * 60 * 1000;
export const TCGPLAYER_DAILY_QUANTITY_LIMITS_BY_SELLER_LEVEL: Record<number, number> = { 1: 100, 2: 500 };
export const TCGPLAYER_SELLER_LEVEL_PATTERN = /Seller Level:\s*Level\s*(\d+)/i;
export const AUTOFILL_ORIGINAL_QUANTITY_DATA_KEY = "maultOriginalQuantity";
export const TCGPLAYER_SAVE_BUTTON_SELECTOR = 'input[type="button"][data-bind*="saveProducts"]';
export const SAVE_REDIRECT_MAX_WAIT_MS = 2 * 60 * 1000;
export const SAVE_START_WAIT_MS = 1_500;
export const AUTO_SAVE_DELAY_MS = 1_500;
export const AUTO_RUN_TAB_TOKEN_KEY = "mault-auto-run-token";
export const TCGPLAYER_PRODUCT_PAGES_URL_PREFIX = "https://store.tcgplayer.com/admin/product/";
export const SAVE_REDIRECT_GRACE_MS = 2_500;
export const PAGE_POLL_INTERVAL_MS = 250;
export const AUTOFILL_WAIT_FOR_ROWS_MS = 10_000;
