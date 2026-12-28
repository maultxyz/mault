import type { PlayingCard } from "@magic-vault/shared";
import {
  ALL_LANGUAGES_PRICE_DETAIL_KEYS,
  ALL_LANGUAGES_PRICE_KEYS,
} from "../constants/card-prices";

export function allLanguagesPricesOf(prices: Partial<PlayingCard>): Partial<PlayingCard> {
  const kept = Object.fromEntries(
    [...ALL_LANGUAGES_PRICE_KEYS, ...ALL_LANGUAGES_PRICE_DETAIL_KEYS].flatMap((key) =>
      prices[key] == null ? [] : [[key, prices[key]]],
    ),
  );
  const finishPrices = Object.entries(prices.finishPrices ?? {}).flatMap(([foilType, { priceEurFoil }]) =>
    priceEurFoil == null ? [] : [[foilType, { priceEurFoil }]],
  );
  return finishPrices.length > 0
    ? { ...kept, finishPrices: Object.fromEntries(finishPrices) }
    : kept;
}
