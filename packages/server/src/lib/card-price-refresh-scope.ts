import type { CardSearchAdapter } from "./interfaces/card-search";
import type {
  CardPriceRefreshScope,
  PriceSourceChanges,
} from "./interfaces/card-price-refresh-scope";

function hasNewPrices(adapter: CardSearchAdapter, changes: PriceSourceChanges): boolean {
  return (
    (!!adapter.tcgplayer &&
      changes.tcgplayerCategoryIds.includes(adapter.tcgplayer.categoryId)) ||
    (!!adapter.cardmarket &&
      changes.cardmarketGameIds.includes(adapter.cardmarket.gameId)) ||
    (!!adapter.cardkingdom && changes.hasCardKingdomChanges) ||
    (!!adapter.manapool && changes.hasManapoolChanges)
  );
}

export function cardPriceRefreshScope(
  adapters: [string, CardSearchAdapter][],
  changes: PriceSourceChanges,
): CardPriceRefreshScope {
  const gameKeysWithNewPrices: string[] = [];
  const gameKeysWithoutNewPrices: string[] = [];
  for (const [gameKey, adapter] of adapters) {
    (hasNewPrices(adapter, changes) ? gameKeysWithNewPrices : gameKeysWithoutNewPrices).push(
      gameKey,
    );
  }
  return { gameKeysWithNewPrices, gameKeysWithoutNewPrices };
}
