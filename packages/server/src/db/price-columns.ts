import { CARD_PRICE_KEYS } from "@magic-vault/shared";
import { doublePrecision, integer } from "drizzle-orm/pg-core";

type CardPriceKey = (typeof CARD_PRICE_KEYS)[number];

export function cardPriceColumnName(key: CardPriceKey): string {
  return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

export function cardPriceColumns() {
  return Object.fromEntries(
    CARD_PRICE_KEYS.map((key) => [key, doublePrecision(cardPriceColumnName(key))]),
  ) as { [Key in CardPriceKey]: ReturnType<typeof doublePrecision> };
}

export function cardPriceCentsColumns() {
  return Object.fromEntries(
    CARD_PRICE_KEYS.map((key) => [`${key}Cents`, integer(`${cardPriceColumnName(key)}_cents`)]),
  ) as { [Key in CardPriceKey as `${Key}Cents`]: ReturnType<typeof integer> };
}
