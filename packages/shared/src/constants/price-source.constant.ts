import type {
  PriceSource,
  PriceSourceFields,
  PriceSourceFoilPriceKey,
  PriceSourcePriceKey,
} from "../interfaces/price-source.interface";
import { PRICE_SOURCE_DEFINITIONS } from "./price-source-definitions.constant";

export const PRICE_SOURCES = Object.keys(PRICE_SOURCE_DEFINITIONS) as PriceSource[];

export const ORG_PRICE_SOURCES: PriceSource[] = PRICE_SOURCES;

export const KNOWN_PRICE_SOURCES_HEADER = "X-Known-Price-Sources";

export const PRICE_SOURCES_WITHOUT_STAMP_PRICES: PriceSource[] = PRICE_SOURCES.filter(
  (source) => !PRICE_SOURCE_DEFINITIONS[source].hasStampPrices,
);

export const DEFAULT_PRICE_SOURCE: PriceSource = "tcgplayer";

export const CARD_PRICE_AT_SCAN_KEYS = PRICE_SOURCES.flatMap((source) => [
  PRICE_SOURCE_DEFINITIONS[source].fields.price,
  PRICE_SOURCE_DEFINITIONS[source].fields.priceFoil,
]) as readonly (PriceSourcePriceKey | PriceSourceFoilPriceKey)[];

export const CARD_PRICE_KEYS = CARD_PRICE_AT_SCAN_KEYS;

export const PRICE_SOURCE_FIELDS = Object.fromEntries(
  PRICE_SOURCES.map((source) => {
    const { fields, currency, symbol } = PRICE_SOURCE_DEFINITIONS[source];
    return [source, { ...fields, currency, symbol }];
  }),
) as Record<PriceSource, PriceSourceFields>;
