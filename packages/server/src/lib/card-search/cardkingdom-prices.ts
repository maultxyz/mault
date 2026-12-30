import type {
  PlayingCard,
  PlayingCardCardKingdomPrice,
} from "@magic-vault/shared";
import { inArray } from "drizzle-orm";
import { singleStatementDb } from "../../db";
import { cardKingdomPrices } from "../../db/schema";
import { onlyPriceRecord } from "./only-price-record";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type { CardKingdomPriceRow } from "../interfaces/cardkingdom";

export function cardKingdomNumber(number: string): string {
  return number
    .trim()
    .toLowerCase()
    .replace(/^0+(?=.)/, "");
}

export function toCardKingdomPrice(row: CardKingdomPriceRow): PlayingCardCardKingdomPrice {
  return {
    productId: row.productId,
    retail: row.retail,
    buylist: row.buylist,
    isBuying: row.buylistQty == null ? undefined : row.buylist != null && row.buylistQty > 0,
    inStock: row.retailQty,
    url: row.url,
  };
}

function pickRow(
  rows: CardKingdomPriceRow[],
  card: PlayingCard,
  isFoil: boolean,
): CardKingdomPriceRow | undefined {
  const candidates = rows.filter(
    (row) =>
      row.isFoil === isFoil && (row.retail != null || row.buylist != null),
  );
  const setCode = card.set.toLowerCase();
  const inSameSet = candidates.filter((row) => row.setCode === setCode);
  return onlyPriceRecord(inSameSet.length > 0 ? inSameSet : candidates);
}

export async function applyCardKingdomPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.cardkingdom;
  if (!pricing || cards.length === 0) return cards;

  const scryfallIds = cards.map(
    (card) => pricing.scryfallIdFromRaw(card) ?? null,
  );
  const ids = [...new Set(scryfallIds.filter((id): id is string => !!id))];
  if (ids.length === 0) return cards;

  const rows = await singleStatementDb
    .select()
    .from(cardKingdomPrices)
    .where(inArray(cardKingdomPrices.scryfallId, ids));
  if (rows.length === 0) return cards;

  const byScryfallId = new Map<string, CardKingdomPriceRow[]>();
  for (const row of rows) {
    if (row.scryfallId) {
      byScryfallId.set(row.scryfallId, [
        ...(byScryfallId.get(row.scryfallId) ?? []),
        row,
      ]);
    }
  }

  return cards.map((card, i) => {
    const id = scryfallIds[i];
    const matched = (id ? byScryfallId.get(id) : undefined) ?? [];
    const regular = pickRow(matched, card, false);
    const foil = pickRow(matched, card, true);
    if (!regular && !foil) return card;
    return {
      ...card,
      priceCardKingdom: regular?.retail ?? null,
      priceCardKingdomFoil: foil?.retail ?? null,
      cardKingdomPrice: regular ? toCardKingdomPrice(regular) : card.cardKingdomPrice,
      cardKingdomPriceFoil: foil ? toCardKingdomPrice(foil) : card.cardKingdomPriceFoil,
    };
  });
}
