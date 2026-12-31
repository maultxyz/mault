import { PRICE_SOURCE_DEFINITIONS } from "./price-source-definitions.constant";

export const MARKETPLACES = [
  {
    key: "tcgplayer",
    name: "TCGplayer",
    listedTag: "listedOnTcgplayer",
    releaseFlag: null,
    priceSource: "tcgplayer",
    listingCurrency: PRICE_SOURCE_DEFINITIONS.tcgplayer.currency,
    integration: {
      listing: "chromeExtension",
      priceUpdates: "chromeExtension",
      orderImport: "fileImport",
      stockSync: "byHand",
    },
  },
  {
    key: "manapool",
    name: "Mana Pool",
    listedTag: "listedOnManapool",
    releaseFlag: "manapoolSync",
    priceSource: "manapool",
    listingCurrency: PRICE_SOURCE_DEFINITIONS.manapool.currency,
    integration: {
      listing: "automatic",
      priceUpdates: "automatic",
      orderImport: "automatic",
      stockSync: "automatic",
    },
  },
  {
    key: "cardmarket",
    name: "Cardmarket",
    listedTag: "listedOnCardmarket",
    releaseFlag: "exportListingChoice",
    priceSource: "cardmarket",
    listingCurrency: PRICE_SOURCE_DEFINITIONS.cardmarket.currency,
    integration: {
      listing: "csvExport",
      priceUpdates: "csvExport",
      orderImport: "fileImport",
      stockSync: "checklist",
    },
  },
] as const;

export const TCGPLAYER_MARKETPLACE_KEY = "tcgplayer";

export const MARKETPLACE_KEYS = MARKETPLACES.map((marketplace) => marketplace.key);

export const MARKETPLACE_LISTED_TAGS = MARKETPLACES.map((marketplace) => marketplace.listedTag);

export const MARKETPLACE_INTEGRATION_METHODS = ["automatic", "chromeExtension", "csvExport", "fileImport", "byHand", "checklist"] as const;

export const MARKETPLACE_ACTIVITY_KINDS = ["listing", "priceUpdates", "orderImport", "stockSync"] as const;

export const MARKETPLACE_STOCK_REMOVAL_REASONS = ["removed", "held"] as const;

export const MARKETPLACE_STOCK_REMOVALS_MAX_ROWS = 500;

export const MARKETPLACE_STOCK_REMOVAL_IDS_MAX = 500;

export const MARKETPLACE_SETTINGS_ERROR_CODES = ["notAllowed", "unknownMarketplace"] as const;

export const MARKETPLACE_LISTING_STATES = ["listed", "unlisted"] as const;

export const MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS = 24;

export const MARKETPLACE_PRICE_UPDATES_MAX_ROWS = 50;

export const MARKETPLACE_PRICE_FILES = {
  tcgplayer: { format: "tcgplayer", addsNoCopies: true },
  manapool: { format: "tcgplayer", addsNoCopies: true },
  cardmarket: { format: "powertools-cardmarket", addsNoCopies: false },
} as const;

export const MARKETPLACE_PRICE_FILE_MAX_COPIES = 100_000;

export const MARKETPLACE_MAX_PRICE = 1_000_000;

export const LISTED_CARDS_PAGE_SIZE = 50;

export const LISTED_CARDS_SEARCH_MAX_LENGTH = 100;

export const LISTED_CARD_SORTS = ["newest", "oldest", "name", "priceHigh", "priceLow"] as const;

export const MARKETPLACE_PRICE_UPDATE_ERROR_CODES = [
  "reconnectNeeded",
  "rateLimited",
  "unavailable",
  "needsUsdPricing",
  "busy",
] as const;
