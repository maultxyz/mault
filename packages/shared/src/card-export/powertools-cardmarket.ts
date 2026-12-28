import {
  CARD_LANGUAGE_NAMES,
  POWERTOOLS_CARDMARKET_GAME_KEYS,
  POWERTOOLS_CONDITION_CODES,
} from "../constants/card-export.constant";
import type { ExportAdapter, GroupedEntry } from "../interfaces/card-export.interface";
import { cardPriceFor } from "../price-source";
import { csvEscape, listingPriceOr } from "./base";
import { cardmarketProductIdOf } from "./cardmarket-product";

const FOIL_FINISH_TYPE = "Foil";
const REGULAR_FINISH_TYPE = "Regular";

function cardmarketId({ card, isFoil, stamp }: GroupedEntry): string {
  return String(cardmarketProductIdOf(card, isFoil, stamp) ?? "");
}

function cardmarketPrice({ card, isFoil, foilType, stamp }: GroupedEntry): string {
  const price = cardPriceFor(card, { isFoil, foilType, stamp }, "cardmarket");
  return price != null ? price.toFixed(2) : "";
}

export const powertoolsCardmarketAdapter: ExportAdapter = {
  key: "powertools-cardmarket",
  label: "TCG Powertools",
  filenameSlug: "tcg-powertools",
  groupBy: "card-foil",
  splitsRowsByStorageStack: true,
  games: POWERTOOLS_CARDMARKET_GAME_KEYS,
  marketplace: "cardmarket",
  productMatch: { source: "cardmarket", productId: cardmarketId },
  listingPriceCurrency: "EUR",
  headers: () => [
    "cardmarketId",
    "quantity",
    "name",
    "set",
    "condition",
    "language",
    "isSigned",
    "price",
    "comment",
    "finishType",
    "buyPrice",
    "location",
  ],
  row: (entry, ctx) => [
    cardmarketId(entry),
    String(entry.quantity),
    csvEscape(entry.card.name),
    csvEscape(entry.card.setName),
    POWERTOOLS_CONDITION_CODES[entry.condition],
    CARD_LANGUAGE_NAMES[entry.language] ?? entry.language,
    "false",
    listingPriceOr(entry, ctx, cardmarketPrice(entry)),
    "",
    entry.isFoil ? FOIL_FINISH_TYPE : REGULAR_FINISH_TYPE,
    "",
    csvEscape(entry.storageStack ?? ""),
  ],
};
