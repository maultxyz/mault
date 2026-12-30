import {
  addDaysToUtcDay,
  CARD_PRICE_HISTORY_MAX_DAYS,
  utcDayOf,
  type CardPriceHistoryPoint,
} from "@magic-vault/shared";
import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../db";
import { cardPriceHistory } from "../db/schema";
import { CARD_PRICE_KEYS, CARD_PRICE_RULES_VERSION } from "./constants/card-prices";
import type { StoredPriceBasis } from "./interfaces/card-prices";
import type {
  CardPriceHistoryKey,
  CardPriceHistoryRow,
  CardPriceHistoryWriter,
  ChangedCardPrices,
} from "./interfaces/card-price-history";

const toCents = (price: number | null) =>
  price == null ? null : Math.round(price * 100);

const fromCents = (cents: number | null) => (cents == null ? null : cents / 100);

function toPoint(row: CardPriceHistoryRow): CardPriceHistoryPoint {
  return {
    day: row.day,
    price: fromCents(row.priceCents),
    priceFoil: fromCents(row.priceFoilCents),
    priceEur: fromCents(row.priceEurCents),
    priceEurFoil: fromCents(row.priceEurFoilCents),
    priceCardKingdom: fromCents(row.priceCardKingdomCents),
    priceCardKingdomFoil: fromCents(row.priceCardKingdomFoilCents),
    priceManapool: fromCents(row.priceManapoolCents),
    priceManapoolFoil: fromCents(row.priceManapoolFoilCents),
  };
}

export function cardPriceHistoryChanges(
  changedPrices: ChangedCardPrices[],
  previousPrices: ReadonlyMap<string, StoredPriceBasis>,
): ChangedCardPrices[] {
  return changedPrices.flatMap((prices) => {
    const previous = previousPrices.get(cardPriceHistoryKey(prices));
    if (!previous) return [prices];
    const hasNewPrice = CARD_PRICE_KEYS.some((key) => prices[key] !== previous[key]);
    if (!hasNewPrice) return [];
    const startsNewPriceBasis =
      previous.rulesVersion !== CARD_PRICE_RULES_VERSION ||
      movedToAnotherCardmarketProduct(previous, prices);
    return [{ ...prices, startsNewPriceBasis }];
  });
}

function movedToAnotherCardmarketProduct(
  previous: StoredPriceBasis,
  { cardmarketProductId }: ChangedCardPrices,
): boolean {
  return (
    previous.cardmarketProductId != null &&
    cardmarketProductId != null &&
    previous.cardmarketProductId !== cardmarketProductId
  );
}

export function cardPriceHistoryKey({ gameKey, lang, cardId }: CardPriceHistoryKey): string {
  return `${gameKey}\u0000${lang}\u0000${cardId}`;
}

export async function recordCardPriceHistory(
  writer: CardPriceHistoryWriter,
  changedPrices: ChangedCardPrices[],
  recordedAt = new Date(),
): Promise<void> {
  if (changedPrices.length === 0) return;
  const day = utcDayOf(recordedAt);
  await writer
    .insert(cardPriceHistory)
    .values(
      changedPrices.map((prices) => ({
        gameKey: prices.gameKey,
        lang: prices.lang,
        cardId: prices.cardId,
        day,
        priceCents: toCents(prices.price),
        priceFoilCents: toCents(prices.priceFoil),
        priceEurCents: toCents(prices.priceEur),
        priceEurFoilCents: toCents(prices.priceEurFoil),
        priceCardKingdomCents: toCents(prices.priceCardKingdom),
        priceCardKingdomFoilCents: toCents(prices.priceCardKingdomFoil),
        priceManapoolCents: toCents(prices.priceManapool),
        priceManapoolFoilCents: toCents(prices.priceManapoolFoil),
        startsNewPriceBasis: prices.startsNewPriceBasis ?? false,
      })),
    )
    .onConflictDoUpdate({
      target: [
        cardPriceHistory.gameKey,
        cardPriceHistory.lang,
        cardPriceHistory.cardId,
        cardPriceHistory.day,
      ],
      set: {
        priceCents: sql`excluded.price_cents`,
        priceFoilCents: sql`excluded.price_foil_cents`,
        priceEurCents: sql`excluded.price_eur_cents`,
        priceEurFoilCents: sql`excluded.price_eur_foil_cents`,
        priceCardKingdomCents: sql`excluded.price_card_kingdom_cents`,
        priceCardKingdomFoilCents: sql`excluded.price_card_kingdom_foil_cents`,
        priceManapoolCents: sql`excluded.price_manapool_cents`,
        priceManapoolFoilCents: sql`excluded.price_manapool_foil_cents`,
        startsNewPriceBasis: sql`${cardPriceHistory.startsNewPriceBasis} OR excluded.starts_new_price_basis`,
      },
    });
}

export async function loadCardPriceHistory(
  { gameKey, lang, cardId }: CardPriceHistoryKey,
  today = new Date(),
): Promise<CardPriceHistoryPoint[]> {
  const windowStart = addDaysToUtcDay(
    utcDayOf(today),
    -(CARD_PRICE_HISTORY_MAX_DAYS - 1),
  );
  const ofCard = and(
    eq(cardPriceHistory.gameKey, gameKey),
    eq(cardPriceHistory.lang, lang),
    eq(cardPriceHistory.cardId, cardId),
  );
  const inWindow = await db
    .select()
    .from(cardPriceHistory)
    .where(and(ofCard, gte(cardPriceHistory.day, windowStart)))
    .orderBy(asc(cardPriceHistory.day));
  const beforeWindow =
    inWindow[0]?.day === windowStart
      ? []
      : await db
          .select()
          .from(cardPriceHistory)
          .where(and(ofCard, lt(cardPriceHistory.day, windowStart)))
          .orderBy(desc(cardPriceHistory.day))
          .limit(1);
  return [...beforeWindow, ...inWindow].map(toPoint);
}
