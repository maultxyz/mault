import {
  cardPricesAtScan,
  tokenBackOf,
  type PlayingCard,
  type ScannedCard,
} from "@magic-vault/shared";
import { and, eq, inArray, or } from "drizzle-orm";
import { singleStatementDb, type Transaction } from "../../db";
import { cardPrices } from "../../db/schema";
import { SAVED_CARD_PRICE_KEYS } from "../constants/card-prices";
import { allLanguagesPricesOf } from "./all-languages-prices";
import type {
  CardPriceScope,
  StoredCardPrices,
} from "../interfaces/card-prices";
import type { CardSearchAdapter } from "../interfaces/card-search";
import { applyCardKingdomPrices } from "./cardkingdom-prices";
import { applyCardmarketPrices } from "./cardmarket-prices";
import { applyManapoolPrices } from "./manapool-prices";
import { purchaseLinksFor, purchaseLinksForTokenBack } from "./purchase-links";
import { ADAPTERS_BY_GAME_KEY } from "./resolve";
import { applyTcgplayerPrices } from "./tcgplayer-prices";

export async function resolveLiveCardPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  return applyManapoolPrices(
    adapter,
    await applyCardKingdomPrices(
      adapter,
      await applyCardmarketPrices(
        adapter,
        await applyTcgplayerPrices(adapter, cards),
      ),
    ),
  );
}

export async function loadStoredCardPrices(
  { gameKey, lang }: CardPriceScope,
  cardIds: string[],
  reader: Pick<Transaction, "select"> = singleStatementDb,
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
      priceManapool: cardPrices.priceManapool,
      priceManapoolFoil: cardPrices.priceManapoolFoil,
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

function stampsWithPrices({
  stamps,
  stampPrices,
  tokenBacks,
}: PlayingCard): string[] | undefined {
  if (tokenBacks) return stamps;
  return stampPrices ? [...new Set([...(stamps ?? []), ...Object.keys(stampPrices)])] : stamps;
}

function withStoredPrices<T extends PlayingCard>(
  card: T,
  { details, ...prices }: StoredCardPrices,
): T {
  return {
    ...withoutSavedPrices(card),
    ...prices,
    ...details,
    foilOnlyFoilType: card.foilOnlyFoilType ?? details?.foilOnlyFoilType,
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
      stamps: stampsWithPrices(pricedCard),
      foilOnlyFoilType: adapter.sourceListsNonFoilPrinting?.(pricedCard)
        ? undefined
        : pricedCard.foilOnlyFoilType,
      hasNoFoilPrinting:
        adapter.sourceListsOnlyNonFoilPrinting?.(pricedCard) || undefined,
      purchaseLinks: purchaseLinksFor(adapter, pricedCard),
    };
  });
}

export function withoutSavedPrices<T extends PlayingCard>(card: T): T {
  const unpriced = { ...card };
  for (const key of SAVED_CARD_PRICE_KEYS) delete unpriced[key];
  return { ...unpriced, price: null, priceFoil: null };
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
      priceManapool: cardPrices.priceManapool,
      priceManapoolFoil: cardPrices.priceManapoolFoil,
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

function isInPricedLanguage(
  { card, language }: Pick<ScannedCard, "card" | "language">,
  collectionLang: string,
): boolean {
  return !language || language.toLowerCase() === scanPriceLang(card, collectionLang).toLowerCase();
}

function withAllLanguagesPricesOnly<T extends PlayingCard>(card: T): T {
  return {
    ...withoutSavedPrices(card),
    ...allLanguagesPricesOf(card),
    pricesAtScan: card.pricesAtScan && {
      priceEur: card.pricesAtScan.priceEur,
      priceEurFoil: card.pricesAtScan.priceEurFoil,
    },
  };
}

function withTokenBackPurchaseLinks<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  card: T,
  stamp: string | null | undefined,
): T {
  const tokenBack = tokenBackOf(card, stamp);
  return tokenBack
    ? { ...card, purchaseLinks: purchaseLinksForTokenBack(adapter, card, tokenBack) }
    : card;
}

export async function applyStoredPricesToScans<
  T extends Pick<ScannedCard, "card" | "language"> & Partial<Pick<ScannedCard, "stamp">>,
>(
  { gameKey, lang }: { gameKey: string | null | undefined; lang: string },
  scans: T[],
  stored: Map<string, StoredCardPrices> | null,
): Promise<T[]> {
  const adapter = gameKey ? ADAPTERS_BY_GAME_KEY[gameKey] : undefined;
  if (!adapter || !stored) {
    return scans.map((scan) => ({ ...scan, card: withoutSavedPrices(scan.card) }));
  }
  const cards = await applyLoadedCardPrices(
    adapter,
    scans.map((scan) => ({
      ...withoutSavedPrices(scan.card),
      pricesAtScan: cardPricesAtScan(scan.card),
    })),
    stored,
    (card) => storedScanPriceKey(scanPriceLang(card, lang), card.id),
  );
  return scans.map((scan, i) => ({
    ...scan,
    card: withTokenBackPurchaseLinks(
      adapter,
      isInPricedLanguage(scan, lang) ? cards[i] : withAllLanguagesPricesOnly(cards[i]),
      scan.stamp,
    ),
  }));
}

function alternativeMatchScans(
  scans: Partial<Pick<ScannedCard, "alternativeMatches">>[],
): Pick<ScannedCard, "card">[] {
  return scans.flatMap(({ alternativeMatches }) => (alternativeMatches ?? []).map((card) => ({ card })));
}

async function applyStoredPricesToAlternativeMatches<
  T extends Partial<Pick<ScannedCard, "alternativeMatches">>,
>(
  scope: { gameKey: string | null | undefined; lang: string },
  scans: T[],
  stored: Map<string, StoredCardPrices> | null,
): Promise<T[]> {
  const priced = await applyStoredPricesToScans(scope, alternativeMatchScans(scans), stored);
  let next = 0;
  return scans.map((scan) =>
    scan.alternativeMatches
      ? { ...scan, alternativeMatches: scan.alternativeMatches.map(() => priced[next++].card) }
      : scan,
  );
}

export async function applyCardPricesToAlternativeMatches<
  T extends Partial<Pick<ScannedCard, "alternativeMatches">>,
>(
  gameKey: string | null | undefined,
  lang: string,
  scans: T[],
  reader: Pick<Transaction, "select"> = singleStatementDb,
): Promise<T[]> {
  const alternatives = alternativeMatchScans(scans);
  if (alternatives.length === 0) return scans;
  return applyStoredPricesToAlternativeMatches(
    { gameKey, lang },
    scans,
    await loadStoredScanPrices(reader, gameKey, lang, alternatives),
  );
}

export async function applyCardPricesToScans<
  T extends Pick<ScannedCard, "card" | "language"> &
    Partial<Pick<ScannedCard, "stamp" | "alternativeMatches">>,
>(
  gameKey: string | null | undefined,
  lang: string,
  scans: T[],
): Promise<T[]> {
  const scope = { gameKey, lang };
  const stored = await loadStoredScanPrices(singleStatementDb, gameKey, lang, [
    ...scans,
    ...alternativeMatchScans(scans),
  ]);
  return applyStoredPricesToAlternativeMatches(
    scope,
    await applyStoredPricesToScans(scope, scans, stored),
    stored,
  );
}
