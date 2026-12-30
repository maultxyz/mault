import {
  FIRST_EDITION_STAMP,
  UNLIMITED_EDITION_STAMP,
  type CardStampPrices,
  type PlayingCard,
  type PlayingCardCardmarketPrice,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { singleStatementDb } from "../../db";
import { cardmarketPrices, cardmarketProducts } from "../../db/schema";
import type { CardSearchAdapter, CardmarketPricing } from "../interfaces/card-search";
import type { TokenBackPriceSource } from "../interfaces/token-back-prices";
import { onlyPriceRecord } from "./only-price-record";
import { tokenBackProductIds, withTokenBackPrices } from "./token-back-prices";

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
  const id = Number(pricing.productIdFromRaw?.(card));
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
      : await singleStatementDb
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
  return price?.trend ?? null;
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

function knownFoilTypes(card: PlayingCard): Set<string> {
  return new Set([
    ...(card.foilTypes ?? []),
    ...(card.mainFoilTypes ?? []),
    ...Object.keys(card.finishPrices ?? {}),
    ...(card.foilOnlyFoilType ? [card.foilOnlyFoilType] : []),
  ]);
}

function withFoilTypePriceEur(
  card: PlayingCard,
  foilType: string,
  priceEurFoil: number,
): PlayingCard["finishPrices"] {
  return {
    ...card.finishPrices,
    [foilType]: { ...card.finishPrices?.[foilType], priceEurFoil },
  };
}

function withFoilColumnPrices<T extends PlayingCard>(
  card: T,
  foilType: string,
  regular: PlayingCardCardmarketPrice | undefined,
  foil: PlayingCardCardmarketPrice | undefined,
): T {
  const foilTypes = knownFoilTypes(card);
  const comesInFoilType = foilTypes.has(foilType) && card.foilOnlyFoilType !== foilType;
  const cardmarketPriceFoil = comesInFoilType ? foil : undefined;
  const priceEurFoil = cardmarketMarketPrice(cardmarketPriceFoil);
  return {
    ...card,
    priceEur: cardmarketMarketPrice(regular),
    priceEurFoil: foilTypes.size === 1 ? priceEurFoil : null,
    finishPrices:
      priceEurFoil == null
        ? card.finishPrices
        : withFoilTypePriceEur(card, foilType, priceEurFoil),
    cardmarketPrice: regular ?? card.cardmarketPrice,
    cardmarketPriceFoil,
  };
}

function productPrices(row: typeof cardmarketPrices.$inferSelect): {
  regular: PlayingCardCardmarketPrice | undefined;
  foil: PlayingCardCardmarketPrice | undefined;
} {
  const regular = {
    productId: row.productId,
    low: row.low,
    trend: row.trend,
    avg: row.avg,
    avg7: row.avg7,
    avg30: row.avg30,
  };
  const foil = {
    productId: row.productId,
    low: row.lowFoil,
    trend: row.trendFoil,
    avg: row.avgFoil,
    avg7: row.avg7Foil,
    avg30: row.avg30Foil,
  };
  return {
    regular: hasPrice(regular) ? regular : undefined,
    foil: hasPrice(foil) ? foil : undefined,
  };
}

export function cardmarketTokenBackPriceSource(
  rowsByProductId: ReadonlyMap<number, typeof cardmarketPrices.$inferSelect>,
): TokenBackPriceSource<typeof cardmarketPrices.$inferSelect> {
  return {
    productIdOf: (back) => back.cardmarketProductId,
    recordFor: (productId) => rowsByProductId.get(productId),
    stampPricesOf: (row): CardStampPrices | null => {
      const { regular, foil } = productPrices(row);
      if (!regular && !foil) return null;
      return {
        ...(regular ? { cardmarketPrice: regular, priceEur: cardmarketMarketPrice(regular) } : {}),
        ...(foil ? { cardmarketPriceFoil: foil, priceEurFoil: cardmarketMarketPrice(foil) } : {}),
      };
    },
  };
}

export async function applyCardmarketPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.cardmarket;
  if (!pricing) return cards;

  const productIdsByCard = await resolveProductIds(pricing, cards);
  const productIds = [
    ...new Set([
      ...productIdsByCard.flat(),
      ...tokenBackProductIds(cards, (back) => back.cardmarketProductId),
    ]),
  ];
  if (productIds.length === 0) return cards;

  const rows = await singleStatementDb
    .select()
    .from(cardmarketPrices)
    .where(inArray(cardmarketPrices.productId, productIds));
  const byProduct = new Map(rows.map((row) => [row.productId, row]));
  const tokenBackPrices = cardmarketTokenBackPriceSource(byProduct);

  return cards.map((unpricedCard, i) => {
    const card = withTokenBackPrices(unpricedCard, tokenBackPrices);
    const row = byProduct.get(onlyPriceRecord(productIdsByCard[i]) ?? -1);
    if (!row) return card;
    if (pricing.hasOneProductForAllEditions && isPricedByEdition(card)) return card;

    const { regular, foil } = productPrices(row);
    const priced = pricing.foilColumnFoilType
      ? withFoilColumnPrices(card, pricing.foilColumnFoilType, regular, foil)
      : {
          ...card,
          priceEur: cardmarketMarketPrice(regular),
          priceEurFoil: cardmarketMarketPrice(foil),
          cardmarketPrice: regular ?? card.cardmarketPrice,
          cardmarketPriceFoil: foil ?? card.cardmarketPriceFoil,
        };
    if (!card.foilOnlyFoilType) return priced;
    const onlyFinishPrice = cardmarketMarketPrice(
      foilOnlyCardmarketPrice(pricing, card, regular, foil),
    );
    return {
      ...priced,
      priceEur: null,
      finishPrices:
        onlyFinishPrice == null
          ? priced.finishPrices
          : withFoilTypePriceEur(priced, card.foilOnlyFoilType, onlyFinishPrice),
    };
  });
}
