import { DISTANCE_THRESHOLD } from "@magic-vault/shared";
import { cardMatchSegments } from "../../lib/card-match-index";
import {
  cardIdOfRow,
  nearestCardFacesOffMainThread,
  normalizedEmbedding,
} from "../../lib/card-match-search";
import { matchScopeForGame, tagWithGame } from "../../lib/card-search/match-games";
import {
  GAME_ONLY_MATCH_FACE_LIMIT,
  GAME_ONLY_MATCH_MESSAGE,
} from "../../lib/constants/card-search";
import type { CardSearchEmbeddings } from "@magic-vault/shared";
import type { CardMatchSearchResult } from "../../lib/interfaces/card-search";
import { attachMatchedCards } from "./shared";

export async function findGameOnlyMatch(
  gameKeys: string[],
  embeddings: CardSearchEmbeddings,
): Promise<CardMatchSearchResult> {
  const query = normalizedEmbedding(embeddings.embedding);
  const nearestPerGame = await Promise.all(
    gameKeys.map(async (gameKey) => {
      const scope = matchScopeForGame(gameKey);
      const [face] = await nearestCardFacesOffMainThread(
        await cardMatchSegments(scope),
        query,
        GAME_ONLY_MATCH_FACE_LIMIT,
        { refusesWhenBusy: true },
      );
      return face ? { scope, face } : null;
    }),
  );
  const closest = nearestPerGame.reduce<(typeof nearestPerGame)[number]>(
    (best, candidate) =>
      candidate && (!best || candidate.face.distance < best.face.distance)
        ? candidate
        : best,
    null,
  );
  if (!closest || closest.face.distance >= DISTANCE_THRESHOLD) {
    return {
      message: GAME_ONLY_MATCH_MESSAGE,
      success: true,
      data: null,
      nearestDistance: closest?.face.distance ?? null,
    };
  }
  const { scope, face } = closest;
  const cardId = cardIdOfRow(face.segment, face.row);
  const attached = await attachMatchedCards(
    {
      message: GAME_ONLY_MATCH_MESSAGE,
      success: true,
      data: [
        {
          id: cardId,
          cardId,
          lang: face.segment.lang,
          distance: face.distance,
          confidence: 1,
        },
      ],
      nearestDistance: face.distance,
    },
    scope.gameKey,
    scope.lang,
  );
  return tagWithGame(attached, scope.gameKey);
}
