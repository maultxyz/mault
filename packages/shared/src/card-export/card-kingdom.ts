import { csvEscape } from "./base";
import type { ExportAdapter, GroupedEntry } from "../interfaces/card-export.interface";

function cardKingdomProductId({ card, isFoil }: GroupedEntry): string {
  const productId = (isFoil ? card.cardKingdomPriceFoil : card.cardKingdomPrice)?.productId;
  return productId != null ? String(productId) : "";
}

export const cardKingdomAdapter: ExportAdapter = {
  key: "cardkingdom",
  label: "Card Kingdom Buylist",
  filenameSlug: "cardkingdom",
  groupBy: "card-foil",
  games: ["mtg"],
  productMatch: { source: "cardkingdom", productId: cardKingdomProductId },
  headers: () => ["Title", "Edition", "Foil", "Quantity"],
  row: ({ card, quantity, isFoil }) => [
    csvEscape(card.name),
    csvEscape(card.setName),
    isFoil ? "True" : "False",
    String(quantity),
  ],
};
