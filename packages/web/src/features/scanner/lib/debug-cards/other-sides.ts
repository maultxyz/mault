import type { PlayingCard } from "@magic-vault/shared";
import { searchCards } from "@/features/cards/api/card-search";
import {
  OTHER_SIDES_DEBUG_SEARCH_MAX_PAGES,
  OTHER_SIDES_DEBUG_SEARCH_QUERY,
} from "@/lib/constants/scanner";

export async function findDebugCardWithOtherSides(collectionGuid: string): Promise<PlayingCard | null> {
  let offset = 0;
  for (let page = 0; page < OTHER_SIDES_DEBUG_SEARCH_MAX_PAGES; page++) {
    const result = await searchCards(OTHER_SIDES_DEBUG_SEARCH_QUERY, collectionGuid, offset).catch(() => null);
    const cards = result?.data?.cards ?? [];
    const card = cards.find((candidate) => !!candidate.tokenBacks?.length);
    if (card) return card;
    if (result?.data?.nextOffset == null) return null;
    offset = result.data.nextOffset;
  }
  return null;
}
