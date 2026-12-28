import type { CardStampPrices, PlayingCard } from "@magic-vault/shared";
import {
  ALL_LANGUAGES_PRICE_DETAIL_KEYS,
  ALL_LANGUAGES_PRICE_KEYS,
  CARDMARKET_STAMP_PRICE_KEYS,
} from "../constants/card-prices";

function onlyCardmarketStampPrices(prices: CardStampPrices): CardStampPrices {
  return Object.fromEntries(
    CARDMARKET_STAMP_PRICE_KEYS.flatMap((key) =>
      prices[key] == null ? [] : [[key, prices[key]]],
    ),
  );
}

export function allLanguagesPricesOf(prices: Partial<PlayingCard>): Partial<PlayingCard> {
  const kept = Object.fromEntries(
    [...ALL_LANGUAGES_PRICE_KEYS, ...ALL_LANGUAGES_PRICE_DETAIL_KEYS].flatMap((key) =>
      prices[key] == null ? [] : [[key, prices[key]]],
    ),
  );
  const finishPrices = Object.entries(prices.finishPrices ?? {}).flatMap(([foilType, { priceEurFoil }]) =>
    priceEurFoil == null ? [] : [[foilType, { priceEurFoil }]],
  );
  const stampPrices = Object.entries(prices.stampPrices ?? {}).flatMap(([stamp, priced]) => {
    const keptStampPrices = onlyCardmarketStampPrices(priced);
    return Object.keys(keptStampPrices).length === 0 ? [] : [[stamp, keptStampPrices]];
  });
  return {
    ...kept,
    ...(finishPrices.length > 0 ? { finishPrices: Object.fromEntries(finishPrices) } : {}),
    ...(stampPrices.length > 0 ? { stampPrices: Object.fromEntries(stampPrices) } : {}),
  };
}
