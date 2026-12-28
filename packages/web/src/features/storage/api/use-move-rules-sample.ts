import { rulePreviewCardsQueryOptions } from "@/features/collections/api/collection-cards";
import type { MoveRulesSample } from "@/lib/interfaces/storage";
import {
  MOVE_RULES_PREVIEW_COLLECTIONS_MAX,
  newestScannedCards,
  type CollectionCardsPage,
} from "@magic-vault/shared";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";

function combineSamples(
  results: UseQueryResult<CollectionCardsPage>[],
): MoveRulesSample {
  return {
    cards: newestScannedCards(results.map((result) => result.data?.items ?? [])),
    isLoading: results.some((result) => result.isLoading),
    isError: results.some((result) => result.isError),
  };
}

export function useMoveRulesSample(
  sourceCollectionGuids: string[],
): MoveRulesSample {
  return useQueries({
    queries: sourceCollectionGuids
      .slice(0, MOVE_RULES_PREVIEW_COLLECTIONS_MAX)
      .map((guid) => rulePreviewCardsQueryOptions(guid)),
    combine: combineSamples,
  });
}
