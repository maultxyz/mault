export const MARKETPLACES = [
  {
    key: "tcgplayer",
    name: "TCGplayer",
    listedTag: "listedOnTcgplayer",
    releaseFlag: null,
    listingCurrency: "USD",
    updatesPricesFromMault: false,
  },
  {
    key: "manapool",
    name: "Mana Pool",
    listedTag: "listedOnManapool",
    releaseFlag: "manapoolSync",
    listingCurrency: "USD",
    updatesPricesFromMault: true,
  },
] as const;

export const TCGPLAYER_MARKETPLACE_KEY = "tcgplayer";

export const MARKETPLACE_KEYS = MARKETPLACES.map((marketplace) => marketplace.key);

export const MARKETPLACE_LISTED_TAGS = MARKETPLACES.map((marketplace) => marketplace.listedTag);

export const MARKETPLACE_LISTING_STATES = ["listed", "unlisted"] as const;

export const MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS = 24;

export const MARKETPLACE_PRICE_UPDATES_MAX_ROWS = 50;

export const MARKETPLACE_PRICE_UPDATE_ERROR_CODES = [
  "reconnectNeeded",
  "rateLimited",
  "unavailable",
  "needsUsdPricing",
  "busy",
] as const;
