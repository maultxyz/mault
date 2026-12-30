import {
  collectionCardsKeys,
  loadCollectionCopyCounts,
} from "@/features/collections/api/collection-cards";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { COLLECTION_COPY_RULES_FLAG } from "@/lib/constants/bins";
import { SET_COMPLETION_FLAG } from "@/lib/constants/set-completion";
import {
  CollectionCopyCounter,
  usesCollectionCopyRules,
  type BinConfig,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export function useSortTestCollectionCopies(configs: BinConfig[]): CollectionCopyCounter | null {
  const { activeCollection } = useCollections();
  const collectionGuid = activeCollection?.guid;
  const isCollectionCopyRulesEnabled = useFeatureFlag(COLLECTION_COPY_RULES_FLAG);
  const isSetCompletionEnabled = useFeatureFlag(SET_COMPLETION_FLAG);
  const needsCollectionCopies =
    (isCollectionCopyRulesEnabled || isSetCompletionEnabled) && usesCollectionCopyRules(configs);
  const { data: counts } = useQuery({
    queryKey: collectionCardsKeys.copyCounts(collectionGuid),
    queryFn: ({ signal }) => loadCollectionCopyCounts(collectionGuid ?? "", signal),
    enabled: needsCollectionCopies && !!collectionGuid,
    staleTime: 0,
  });
  return useMemo(
    () => (needsCollectionCopies && counts ? new CollectionCopyCounter(counts) : null),
    [needsCollectionCopies, counts],
  );
}
