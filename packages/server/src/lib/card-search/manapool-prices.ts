import type { PlayingCard } from "@magic-vault/shared";
import { inArray } from "drizzle-orm";
import { singleStatementDb } from "../../db";
import { manapoolPrices } from "../../db/schema";
import { onlyPriceRecord } from "./only-price-record";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type { ManapoolPriceRow } from "../interfaces/manapool-prices";

export async function applyManapoolPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.manapool;
  if (!pricing || cards.length === 0) return cards;

  const scryfallIds = cards.map((card) => pricing.scryfallIdFromRaw(card) ?? null);
  const ids = [...new Set(scryfallIds.filter((id): id is string => !!id))];
  if (ids.length === 0) return cards;

  const rows = await singleStatementDb
    .select()
    .from(manapoolPrices)
    .where(inArray(manapoolPrices.scryfallId, ids));
  if (rows.length === 0) return cards;

  const byScryfallId = new Map<string, ManapoolPriceRow[]>();
  for (const row of rows) {
    if (row.scryfallId) {
      byScryfallId.set(row.scryfallId, [...(byScryfallId.get(row.scryfallId) ?? []), row]);
    }
  }

  return cards.map((card, i) => {
    const id = scryfallIds[i];
    const record = onlyPriceRecord((id ? byScryfallId.get(id) : undefined) ?? []);
    if (!record) return card;
    return {
      ...card,
      priceManapool: record.market,
      priceManapoolFoil: record.marketFoil,
      manapoolUrl: record.url ?? undefined,
    };
  });
}
