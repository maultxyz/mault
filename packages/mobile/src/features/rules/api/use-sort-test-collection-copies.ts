import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { CollectionCopyCounter, usesCollectionCopyRules, type BinConfig } from "@magic-vault/shared";
import { useCollectionCopyCountsEnabled } from "@/features/rules/api/use-collection-copy-rule-fields";
import { collectionCopyCountsQueryOptions } from "@/features/scanner/api/bin-counts";

export function useSortTestCollectionCopies(
  collectionGuid: string | undefined,
  bins: BinConfig[],
): CollectionCopyCounter | null {
  const isCopyCountsEnabled = useCollectionCopyCountsEnabled();
  const needsCollectionCopies = isCopyCountsEnabled && usesCollectionCopyRules(bins);
  const { data: counts } = useQuery({
    ...collectionCopyCountsQueryOptions(collectionGuid),
    enabled: needsCollectionCopies && !!collectionGuid,
  });
  return useMemo(
    () => (needsCollectionCopies && counts ? new CollectionCopyCounter(counts) : null),
    [needsCollectionCopies, counts],
  );
}
