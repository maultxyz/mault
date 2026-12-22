import { OCR_REGIONS_BY_GAME_KEY } from "./constants/ocr-regions.constant";
import type { GameCoverage } from "./interfaces/games.interface";
import type { OcrRegionGame } from "./interfaces/ocr-region.interface";

export function syncedOcrRegionGames(coverage: readonly GameCoverage[]): OcrRegionGame[] {
  return coverage
    .filter((game) => game.cardCount > 0 && OCR_REGIONS_BY_GAME_KEY[game.key])
    .map((game) => ({
      key: game.key,
      name: game.name,
      lang: game.languages[0] ?? "en",
      regions: OCR_REGIONS_BY_GAME_KEY[game.key],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
