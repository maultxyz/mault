import { toCardCondition, type ExportableCard, type ScanPileCsvExportRequest } from "@magic-vault/shared";
import { resolveCardSearchForGame } from "./card-search/resolve";
import { searchCardsByIds } from "./card-search/stored-cards";
import type { FindCatalogCards, ScanPileExportCards } from "./interfaces/scan-pile-export";

export async function loadScanPileExportCards(
  pileCards: ScanPileCsvExportRequest["cards"],
  findCatalogCards: FindCatalogCards = searchCardsByIds,
): Promise<ScanPileExportCards> {
  const indexesByGameAndLang = new Map<string, number[]>();
  pileCards.forEach(({ gameKey, lang }, index) => {
    const key = JSON.stringify([gameKey, lang]);
    const indexes = indexesByGameAndLang.get(key);
    if (indexes) indexes.push(index);
    else indexesByGameAndLang.set(key, [index]);
  });
  const exportCards: (ExportableCard | null)[] = pileCards.map(() => null);
  for (const indexes of indexesByGameAndLang.values()) {
    const { gameKey, lang } = pileCards[indexes[0]];
    const resolved = resolveCardSearchForGame(gameKey, lang);
    if (!resolved) continue;
    const catalogCards = await findCatalogCards(resolved, [
      ...new Set(indexes.map((index) => pileCards[index].cardId)),
    ]);
    for (const index of indexes) {
      const { cardId, isFoil, foilType, stamp, condition, scannedAt } = pileCards[index];
      const catalogCard = catalogCards.get(cardId);
      if (!catalogCard) continue;
      exportCards[index] = {
        card: { ...catalogCard, lang: catalogCard.lang ?? lang, distance: 0, confidence: 1 },
        isFoil,
        foilType,
        stamp,
        condition: toCardCondition(condition),
        scannedAt,
      };
    }
  }
  const cards = exportCards.filter((card) => card !== null);
  return { cards, missingCardCount: pileCards.length - cards.length };
}
