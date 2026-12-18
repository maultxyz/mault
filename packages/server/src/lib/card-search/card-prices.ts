import {
  cardPricesAtScan,
  type PlayingCard,
  type ScannedCard,
} from "@magic-vault/shared";
import { and, eq, inArray, or } from "drizzle-orm";
import { db, type Transaction } from "../../db";
import { cardPrices } from "../../db/schema";
import type {
  CardPriceScope,
  StoredCardPrices,
} from "../interfaces/card-prices";
import type { CardSearchAdapter } from "../interfaces/card-search";
import { applyCardKingdomPrices } from "./cardkingdom-prices";
import { applyCardmarketPrices } from "./cardmarket-prices";
import { purchaseLinksFor } from "./purchase-links";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";
import { applyTcgplayerPrices } from "./tcgplayer-prices";

export async function resolveLiveCardPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  return applyCardKingdomPrices(
    adapter,
    await applyCardmarketPrices(
      adapter,
      await applyTcgplayerPrices(adapter, cards),
    ),
  );
}

export async function loadStoredCardPrices(
  { gameKey, lang }: CardPriceScope,
  cardIds: string[],
  reader: Pick<Transaction, "select"> = db,
): Promise<Map<string, StoredCardPrices>> {
  const ids = [...new Set(cardIds)];
  if (ids.length === 0) return new Map();
  const rows = await reader
    .select({
      cardId: cardPrices.cardId,
      price: cardPrices.price,
      priceFoil: cardPrices.priceFoil,
      priceEur: cardPrices.priceEur,
      priceEurFoil: cardPrices.priceEurFoil,
      priceCardKingdom: cardPrices.priceCardKingdom,
      priceCardKingdomFoil: cardPrices.priceCardKingdomFoil,
      details: cardPrices.details,
    })
    .from(cardPrices)
    .where(
      and(
        eq(cardPrices.gameKey, gameKey),
        eq(cardPrices.lang, lang),
        inArray(cardPrices.cardId, ids),
      ),
    );
  return new Map(rows.map(({ cardId, ...prices }) => [cardId, prices]));
}

function withStoredPrices<T extends PlayingCard>(
  card: T,
  stored: StoredCardPrices,
): T {
  const details = stored.details ?? {};
  return {
    ...card,
    price: stored.price ?? card.price,
    priceFoil: stored.priceFoil ?? card.priceFoil,
    priceEur: stored.priceEur ?? card.priceEur,
    priceEurFoil: stored.priceEurFoil ?? card.priceEurFoil,
    priceCardKingdom: stored.priceCardKingdom ?? card.priceCardKingdom,
    priceCardKingdomFoil:
      stored.priceCardKingdomFoil ?? card.priceCardKingdomFoil,
    priceRange: details.priceRange ?? card.priceRange,
    priceRangeFoil: details.priceRangeFoil ?? card.priceRangeFoil,
    cardmarketPrice: details.cardmarketPrice ?? card.cardmarketPrice,
    cardmarketPriceFoil:
      details.cardmarketPriceFoil ?? card.cardmarketPriceFoil,
    cardKingdomPrice: details.cardKingdomPrice ?? card.cardKingdomPrice,
    cardKingdomPriceFoil:
      details.cardKingdomPriceFoil ?? card.cardKingdomPriceFoil,
    finishPrices: details.finishPrices ?? card.finishPrices,
    priceByCondition: details.priceByCondition ?? card.priceByCondition,
    priceFoilByCondition:
      details.priceFoilByCondition ?? card.priceFoilByCondition,
    listingCountByCondition:
      details.listingCountByCondition ?? card.listingCountByCondition,
    listingCountFoilByCondition:
      details.listingCountFoilByCondition ?? card.listingCountFoilByCondition,
    foilOnlyFoilType: card.foilOnlyFoilType ?? details.foilOnlyFoilType,
  };
}

export async function applyCardPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  scope: CardPriceScope,
  cards: T[],
): Promise<T[]> {
  if (cards.length === 0) return cards;
  const stored = await loadStoredCardPrices(
    scope,
    cards.map((card) => card.id),
  );
  return applyLoadedCardPrices(adapter, cards, stored);
}

export async function applyLoadedCardPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
  stored: Map<string, StoredCardPrices>,
  priceKeyOf: (card: T) => string = (card) => card.id,
): Promise<T[]> {
  if (cards.length === 0) return cards;
  const needsLive = (card: T) => !stored.has(priceKeyOf(card)) && card.raw != null;
  const live = cards.filter(needsLive);
  const priced =
    live.length > 0 ? await resolveLiveCardPrices(adapter, live) : [];

  let next = 0;
  return cards.map((card) => {
    const prices = stored.get(priceKeyOf(card));
    const pricedCard = prices
      ? withStoredPrices(card, prices)
      : needsLive(card)
        ? priced[next++]
        : card;
    return {
      ...pricedCard,
      foilOnlyFoilType: adapter.sourceListsNonFoilPrinting?.(pricedCard)
        ? undefined
        : pricedCard.foilOnlyFoilType,
      hasNoFoilPrinting:
        adapter.sourceListsOnlyNonFoilPrinting?.(pricedCard) || undefined,
      purchaseLinks: purchaseLinksFor(adapter, pricedCard),
    };
  });
}

function storedScanPriceKey(lang: string, cardId: string): string {
  return `${lang}\u0000${cardId}`;
}

function scanPriceLang(card: Pick<PlayingCard, "lang">, collectionLang: string): string {
  return card.lang ?? collectionLang;
}

export function storedScanPricesFromRows(
  collectionLang: string,
  rows: { card: Pick<PlayingCard, "id" | "lang">; prices: StoredCardPrices | null }[],
): Map<string, StoredCardPrices> {
  const prices = new Map<string, StoredCardPrices>();
  for (const { card, prices: stored } of rows) {
    if (stored) prices.set(storedScanPriceKey(scanPriceLang(card, collectionLang), card.id), stored);
  }
  return prices;
}

export async function loadStoredScanPrices(
  reader: Pick<Transaction, "select">,
  gameKey: string | null | undefined,
  lang: string,
  scans: Pick<ScannedCard, "card">[],
): Promise<Map<string, StoredCardPrices> | null> {
  if (!gameKey || !ADAPTERS_BY_GAME_KEY[gameKey]) return null;
  const idsByLang = new Map<string, Set<string>>();
  for (const { card } of scans) {
    const cardLang = scanPriceLang(card, lang);
    const ids = idsByLang.get(cardLang) ?? new Set<string>();
    ids.add(card.id);
    idsByLang.set(cardLang, ids);
  }
  if (idsByLang.size === 0) return new Map();
  const rows = await reader
    .select({
      lang: cardPrices.lang,
      cardId: cardPrices.cardId,
      price: cardPrices.price,
      priceFoil: cardPrices.priceFoil,
      priceEur: cardPrices.priceEur,
      priceEurFoil: cardPrices.priceEurFoil,
      priceCardKingdom: cardPrices.priceCardKingdom,
      priceCardKingdomFoil: cardPrices.priceCardKingdomFoil,
      details: cardPrices.details,
    })
    .from(cardPrices)
    .where(
      and(
        eq(cardPrices.gameKey, gameKey),
        or(
          ...[...idsByLang].map(([cardLang, ids]) =>
            and(eq(cardPrices.lang, cardLang), inArray(cardPrices.cardId, [...ids])),
          ),
        ),
      ),
    );
  return new Map(
    rows.map(({ lang: rowLang, cardId, ...prices }) => [storedScanPriceKey(rowLang, cardId), prices]),
  );
}

export async function applyStoredPricesToScans<T extends ScannedCard>(
  { gameKey, lang }: { gameKey: string | null | undefined; lang: string },
  scans: T[],
  stored: Map<string, StoredCardPrices> | null,
): Promise<T[]> {
  const adapter = gameKey ? ADAPTERS_BY_GAME_KEY[gameKey] : undefined;
  if (!adapter || !stored) return scans;
  const cards = await applyLoadedCardPrices(
    adapter,
    scans.map((scan) => ({
      ...scan.card,
      pricesAtScan: cardPricesAtScan(scan.card),
    })),
    stored,
    (card) => storedScanPriceKey(scanPriceLang(card, lang), card.id),
  );
  return scans.map((scan, i) => ({ ...scan, card: cards[i] }));
}

export async function applyCardPricesToScans<T extends ScannedCard>(
  gameKey: string | null | undefined,
  lang: string,
  scans: T[],
): Promise<T[]> {
  return applyStoredPricesToScans(
    { gameKey, lang },
    scans,
    await loadStoredScanPrices(db, gameKey, lang, scans),
  );
}
