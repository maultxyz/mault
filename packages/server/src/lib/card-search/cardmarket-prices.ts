import {
  FIRST_EDITION_STAMP,
  UNLIMITED_EDITION_STAMP,
  type PlayingCard,
  type PlayingCardCardmarketPrice,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../db";
import { cardmarketPrices, cardmarketProducts } from "../../db/schema";
import type { CardSearchAdapter, CardmarketPricing } from "../interfaces/card-search";
import { onlyPriceRecord } from "./only-price-record";

export function cardmarketMatchName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function directProductId(
  pricing: CardmarketPricing,
  card: PlayingCard,
): number | null {
  const id = Number((pricing.pricedProductIdFromRaw ?? pricing.productIdFromRaw)?.(card));
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function resolveProductIds(
  pricing: CardmarketPricing,
  cards: PlayingCard[],
): Promise<number[][]> {
  const direct = cards.map((card) => directProductId(pricing, card));
  const namesByCard = cards.map((card, i) =>
    direct[i] === null
      ? (pricing.productNames?.(card) ?? [])
          .map(cardmarketMatchName)
          .filter(Boolean)
      : [],
  );

  const names = [...new Set(namesByCard.flat())];
  const candidates =
    names.length === 0
      ? []
      : await db
          .select({
            productId: cardmarketProducts.productId,
            matchName: cardmarketProducts.matchName,
          })
          .from(cardmarketProducts)
          .where(
            and(
              eq(cardmarketProducts.gameId, pricing.gameId),
              inArray(cardmarketProducts.matchName, names),
            ),
          );
  const byName = new Map<string, number[]>();
  for (const { productId, matchName } of candidates) {
    const existingEntries = byName.get(matchName);
    if (existingEntries) existingEntries.push(productId);
    else byName.set(matchName, [productId]);
  }

  return cards.map((_, i) => {
    const id = direct[i];
    if (id !== null) return [id];
    return namesByCard[i].map((name) => byName.get(name)).find(Boolean) ?? [];
  });
}

function hasPrice(price: PlayingCardCardmarketPrice): boolean {
  return price.avg != null || price.trend != null || price.low != null;
}

function cardmarketMarketPrice(
  price: PlayingCardCardmarketPrice | null | undefined,
): number | null {
  return price?.avg ?? price?.trend ?? null;
}

export function foilOnlyCardmarketPrice(
  pricing: Pick<CardmarketPricing, "listsFoilOnlyCardsAsRegular"> | undefined,
  { hasSeveralFoilTypes }: Pick<PlayingCard, "hasSeveralFoilTypes">,
  regular: PlayingCardCardmarketPrice | undefined,
  foil: PlayingCardCardmarketPrice | undefined,
): PlayingCardCardmarketPrice | undefined {
  if (pricing?.listsFoilOnlyCardsAsRegular === "always") return regular;
  if (hasSeveralFoilTypes) return undefined;
  return pricing?.listsFoilOnlyCardsAsRegular === "whenSoleFinish" ? regular : foil;
}

function isPricedByEdition(card: PlayingCard): boolean {
  return !!card.stampPrices?.[FIRST_EDITION_STAMP] && !!card.stampPrices[UNLIMITED_EDITION_STAMP];
}

export async function applyCardmarketPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.cardmarket;
  if (!pricing) return cards;

  const productIdsByCard = await resolveProductIds(pricing, cards);
  const productIds = [...new Set(productIdsByCard.flat())];
  if (productIds.length === 0) return cards;

  const rows = await db
    .select()
    .from(cardmarketPrices)
    .where(inArray(cardmarketPrices.productId, productIds));
  const byProduct = new Map(rows.map((row) => [row.productId, row]));

  return cards.map((card, i) => {
    const products = productIdsByCard[i].flatMap((productId) => {
      const row = byProduct.get(productId);
      return row ? [row] : [];
    });
    if (products.length === 0) return card;
    if (pricing.hasOneProductForAllEditions && isPricedByEdition(card)) return card;

    const regular = onlyPriceRecord(
      products
        .map((row) => ({
          productId: row.productId,
          low: row.low,
          trend: row.trend,
          avg: row.avg,
          avg7: row.avg7,
          avg30: row.avg30,
        }))
        .filter(hasPrice),
    );
    const foil = onlyPriceRecord(
      products
        .map((row) => ({
          productId: row.productId,
          low: row.lowFoil,
          trend: row.trendFoil,
          avg: row.avgFoil,
          avg7: row.avg7Foil,
          avg30: row.avg30Foil,
        }))
        .filter(hasPrice),
    );
    const priceEur = cardmarketMarketPrice(regular);
    const priceEurFoil = cardmarketMarketPrice(foil);
    if (card.foilOnlyFoilType) {
      const onlyFinish = foilOnlyCardmarketPrice(pricing, card, regular, foil);
      const onlyFinishPrice = cardmarketMarketPrice(onlyFinish);
      return {
        ...card,
        priceEur: null,
        priceEurFoil,
        finishPrices:
          onlyFinishPrice == null
            ? card.finishPrices
            : {
                ...card.finishPrices,
                [card.foilOnlyFoilType]: {
                  ...card.finishPrices?.[card.foilOnlyFoilType],
                  priceEurFoil: onlyFinishPrice,
                },
              },
        cardmarketPrice: regular ?? card.cardmarketPrice,
        cardmarketPriceFoil: foil ?? card.cardmarketPriceFoil,
      };
    }
    return {
      ...card,
      priceEur,
      priceEurFoil,
      cardmarketPrice: regular ?? card.cardmarketPrice,
      cardmarketPriceFoil: foil ?? card.cardmarketPriceFoil,
    };
  });
}
