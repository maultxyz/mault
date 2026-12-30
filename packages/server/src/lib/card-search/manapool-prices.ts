import type { PlayingCard } from "@magic-vault/shared";
import { and, inArray, isNull } from "drizzle-orm";
import { singleStatementDb } from "../../db";
import { manapoolPrices } from "../../db/schema";
import { onlyPriceRecord } from "./only-price-record";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type { ManapoolPriceRow } from "../interfaces/manapool-prices";
import type { TokenBackPriceSource } from "../interfaces/token-back-prices";
import { tokenBackProductIds, withTokenBackPrices } from "./token-back-prices";

function groupedBy<K>(rows: ManapoolPriceRow[], keyOf: (row: ManapoolPriceRow) => K | null): Map<K, ManapoolPriceRow[]> {
  const groups = new Map<K, ManapoolPriceRow[]>();
  for (const row of rows) {
    const key = keyOf(row);
    if (key != null) groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return groups;
}

function manapoolTokenBackPriceSource(
  pairingRowsByProductId: ReadonlyMap<number, ManapoolPriceRow[]>,
): TokenBackPriceSource<ManapoolPriceRow> {
  return {
    productIdOf: (back) => back.tcgplayerProductId,
    recordFor: (productId) => onlyPriceRecord(pairingRowsByProductId.get(productId) ?? []),
    stampPricesOf: (record) => ({
      priceManapool: record.market,
      priceManapoolFoil: record.marketFoil,
      ...(record.url ? { manapoolUrl: record.url } : {}),
    }),
  };
}

export function withManapoolPrices<T extends PlayingCard>(
  card: T,
  rowsForScryfallId: ManapoolPriceRow[],
  pairingRowsByProductId: ReadonlyMap<number, ManapoolPriceRow[]>,
): T {
  const record = onlyPriceRecord(rowsForScryfallId);
  const priced = withTokenBackPrices(card, manapoolTokenBackPriceSource(pairingRowsByProductId));
  if (!record) return priced;
  return {
    ...priced,
    priceManapool: record.market,
    priceManapoolFoil: record.marketFoil,
    manapoolUrl: record.url ?? undefined,
  };
}

export async function applyManapoolPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.manapool;
  if (!pricing || cards.length === 0) return cards;

  const scryfallIds = cards.map((card) => pricing.scryfallIdFromRaw(card) ?? null);
  const ids = [...new Set(scryfallIds.filter((id): id is string => !!id))];
  const backProductIds = tokenBackProductIds(cards, (back) => back.tcgplayerProductId);
  if (ids.length === 0 && backProductIds.length === 0) return cards;

  const rows =
    ids.length > 0
      ? await singleStatementDb.select().from(manapoolPrices).where(inArray(manapoolPrices.scryfallId, ids))
      : [];
  const pairingRows =
    backProductIds.length > 0
      ? await singleStatementDb
          .select()
          .from(manapoolPrices)
          .where(
            and(
              isNull(manapoolPrices.scryfallId),
              inArray(manapoolPrices.tcgplayerProductId, backProductIds),
            ),
          )
      : [];
  if (rows.length === 0 && pairingRows.length === 0) return cards;

  const byScryfallId = groupedBy(rows, (row) => row.scryfallId);
  const pairingRowsByProductId = groupedBy(pairingRows, (row) => row.tcgplayerProductId);
  return cards.map((card, i) => {
    const id = scryfallIds[i];
    return withManapoolPrices(card, (id ? byScryfallId.get(id) : undefined) ?? [], pairingRowsByProductId);
  });
}
