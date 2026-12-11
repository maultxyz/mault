export const MARKETPLACES = [
  { key: "tcgplayer", name: "TCGplayer", listedTag: "listedOnTcgplayer", releaseFlag: null },
  { key: "manapool", name: "Mana Pool", listedTag: "listedOnManapool", releaseFlag: "manapoolSync" },
] as const;

export const MARKETPLACE_KEYS = MARKETPLACES.map((marketplace) => marketplace.key);

export const MARKETPLACE_LISTED_TAGS = MARKETPLACES.map((marketplace) => marketplace.listedTag);

export const MARKETPLACE_LISTING_STATES = ["listed", "unlisted"] as const;

export const MARKETPLACE_RECENTLY_LISTED_WINDOW_HOURS = 24;
