import type {
  PriceSource,
  PriceSourceFields,
} from "../interfaces/price-source.interface";

export const PRICE_SOURCES: PriceSource[] = [
  "tcgplayer",
  "cardmarket",
  "cardkingdom",
  "manapool",
];

export const ORG_PRICE_SOURCES: PriceSource[] = ["tcgplayer", "cardmarket", "cardkingdom", "manapool"];

export const PRICE_SOURCES_UNKNOWN_TO_OLD_STORE_APPS: PriceSource[] = ["manapool"];

export const OLD_STORE_APP_PRICE_SOURCE_FALLBACK: PriceSource = "tcgplayer";

export const KNOWN_PRICE_SOURCES_HEADER = "X-Known-Price-Sources";

export const PRICE_SOURCES_WITHOUT_STAMP_PRICES: PriceSource[] = ["cardkingdom"];

export const DEFAULT_PRICE_SOURCE: PriceSource = "tcgplayer";

export const PRICE_SOURCE_STORE_NAME_KEYS: Record<PriceSource, string> = {
  tcgplayer: "priceTable.heading",
  cardmarket: "priceTable.cardmarketHeading",
  cardkingdom: "priceTable.cardKingdomHeading",
  manapool: "priceTable.manapoolHeading",
};

export const CARD_PRICE_AT_SCAN_KEYS = [
  "price",
  "priceFoil",
  "priceEur",
  "priceEurFoil",
  "priceCardKingdom",
  "priceCardKingdomFoil",
  "priceManapool",
  "priceManapoolFoil",
] as const;

export const CARD_PRICE_KEYS = CARD_PRICE_AT_SCAN_KEYS;

export const PRICE_SOURCE_FIELDS: Record<PriceSource, PriceSourceFields> = {
  tcgplayer: {
    price: "price",
    priceFoil: "priceFoil",
    currency: "USD",
    symbol: "$",
  },
  cardmarket: {
    price: "priceEur",
    priceFoil: "priceEurFoil",
    currency: "EUR",
    symbol: "€",
  },
  cardkingdom: {
    price: "priceCardKingdom",
    priceFoil: "priceCardKingdomFoil",
    currency: "USD",
    symbol: "$",
  },
  manapool: {
    price: "priceManapool",
    priceFoil: "priceManapoolFoil",
    currency: "USD",
    symbol: "$",
  },
};
