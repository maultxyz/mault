import { conditionLabel, csvEscape, finishLabel, groupExportCards } from "./card-export";
import {
  CARD_LANGUAGE_NAMES,
  UNMATCHED_EXPORT_CARDS_HEADERS,
} from "./constants/card-export.constant";
import type {
  ExportableCard,
  ExportAdapter,
  ExportContext,
  UnmatchedExportCard,
} from "./interfaces/card-export.interface";

export function unmatchedExportCards(
  adapter: Pick<ExportAdapter, "productMatch">,
  cards: ExportableCard[],
  ctx: ExportContext,
): UnmatchedExportCard[] {
  const productMatch = adapter.productMatch;
  if (!productMatch) return [];
  return groupExportCards(cards, "card-foil", true)
    .filter((entry) => !productMatch.productId(entry, ctx))
    .map(({ card, isFoil, foilType, stamp, condition, language, quantity }) => ({
      name: card.name,
      setName: card.setName,
      number: card.collectorNumber ?? "",
      condition: conditionLabel(condition),
      finish: [finishLabel(isFoil, foilType), stamp].filter(Boolean).join(", "),
      language: CARD_LANGUAGE_NAMES[language] ?? language.toUpperCase(),
      quantity,
    }));
}

export function unmatchedExportCardCount(cards: UnmatchedExportCard[]): number {
  return cards.reduce((total, card) => total + card.quantity, 0);
}

export function unmatchedExportCardsCsv(cards: UnmatchedExportCard[]): string {
  return [
    UNMATCHED_EXPORT_CARDS_HEADERS.join(","),
    ...cards.map((card) =>
      [card.name, card.setName, card.number, card.condition, card.finish, card.language, String(card.quantity)]
        .map(csvEscape)
        .join(","),
    ),
  ].join("\n");
}
