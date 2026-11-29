import { MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS } from "./marketplaces.constant";

export const TCGPLAYER_SYNC_MODES = ["listAndPrice", "priceOnly", "changedPrices"] as const;

export const TCGPLAYER_LISTING_METHODS = ["csvImport", "checklist", "autofill"] as const;

export const TCGPLAYER_RECENTLY_LISTED_WINDOW_HOURS = MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS;

export const TCGPLAYER_PRODUCT_MANAGE_URL_PREFIX = "https://store.tcgplayer.com/admin/product/manage/";

export const TCGPLAYER_HAND_LISTING_ITEM_STATUSES = ["todo", "listed", "skipped"] as const;

export const TCGPLAYER_IMPORT_HEADERS = [
  "TCGplayer Id",
  "Product Line",
  "Set Name",
  "Product Name",
  "Number",
  "Rarity",
  "Condition",
  "Add to Quantity",
  "TCG Marketplace Price",
] as const;
