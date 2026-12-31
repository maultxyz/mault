import { sql, type SQL } from "drizzle-orm";
import { cardPrices } from "../db/schema";
import { CARD_PRICE_COLUMNS, CARD_PRICE_KEYS } from "./constants/card-prices";
import type { CardPriceKey, CardPriceValues } from "./interfaces/card-prices";

function byCardPriceKey<Value>(valueOf: (key: CardPriceKey) => Value): Record<CardPriceKey, Value> {
  return Object.fromEntries(CARD_PRICE_KEYS.map((key) => [key, valueOf(key)])) as Record<CardPriceKey, Value>;
}

export function cardPriceTableColumns(): Pick<typeof cardPrices, CardPriceKey> {
  return byCardPriceKey((key) => cardPrices[key]);
}

export function excludedCardPriceColumns(): Record<CardPriceKey, SQL> {
  return byCardPriceKey((key) => sql.raw(`excluded.${CARD_PRICE_COLUMNS[key]}`));
}

export function cardPriceValuesOf(card: Partial<Record<CardPriceKey, number | null | undefined>>): CardPriceValues {
  return byCardPriceKey((key) => card[key] ?? null);
}

export function cardPriceCentsOf(
  prices: CardPriceValues,
  toCents: (price: number | null) => number | null,
): Record<`${CardPriceKey}Cents`, number | null> {
  return Object.fromEntries(CARD_PRICE_KEYS.map((key) => [`${key}Cents`, toCents(prices[key])])) as Record<
    `${CardPriceKey}Cents`,
    number | null
  >;
}

export function cardPricesFromCents(
  row: Record<`${CardPriceKey}Cents`, number | null>,
  fromCents: (cents: number | null) => number | null,
): CardPriceValues {
  return byCardPriceKey((key) => fromCents(row[`${key}Cents`]));
}

export function cardPricesChangedSql(): SQL {
  const stored = CARD_PRICE_KEYS.map((key) => sql`${cardPrices[key]}`);
  const excluded = CARD_PRICE_KEYS.map((key) => sql.raw(`excluded.${CARD_PRICE_COLUMNS[key]}`));
  return sql`(
  ${sql.join(stored, sql`, `)}, ${cardPrices.details}, ${cardPrices.rulesVersion}
) IS DISTINCT FROM (
  ${sql.join(excluded, sql`, `)}, excluded.details, excluded.rules_version
)`;
}
