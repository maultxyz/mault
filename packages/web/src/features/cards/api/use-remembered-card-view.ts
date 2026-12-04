import {
  readRememberedCardView,
  storeRememberedCardView,
} from "@/features/cards/lib/remembered-card-view";
import type { RememberedCardViewOptions } from "@/lib/interfaces/cards";
import { DEFAULT_CARD_SORT } from "@magic-vault/shared";
import { useEffect, useRef } from "react";

export function useRememberedCardView({
  collectionGuid,
  sortKey,
  setSortKey,
  filters,
  setFilters,
  activeFilterCount,
}: RememberedCardViewOptions) {
  const restoredGuidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!collectionGuid || restoredGuidRef.current === collectionGuid) return;
    restoredGuidRef.current = collectionGuid;
    const isUrlViewEmpty =
      (sortKey ?? DEFAULT_CARD_SORT) === DEFAULT_CARD_SORT &&
      activeFilterCount === 0;
    if (!isUrlViewEmpty) return;
    const remembered = readRememberedCardView(collectionGuid);
    if (!remembered) return;
    if (remembered.sortKey && remembered.sortKey !== DEFAULT_CARD_SORT) {
      setSortKey(remembered.sortKey);
    }
    setFilters(remembered.filters);
  }, [collectionGuid, sortKey, activeFilterCount, setSortKey, setFilters]);

  useEffect(() => {
    if (!collectionGuid || restoredGuidRef.current !== collectionGuid) return;
    storeRememberedCardView(collectionGuid, { sortKey, filters });
  }, [collectionGuid, sortKey, filters]);
}
