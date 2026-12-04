import { REMEMBERED_CARD_VIEW_STORAGE_KEY_PREFIX } from "@/lib/constants/cards";
import type { RememberedCardView } from "@/lib/interfaces/cards";
import { EMPTY_CARD_FILTERS } from "@magic-vault/shared";

export function readRememberedCardView(
  collectionGuid: string,
): RememberedCardView | null {
  try {
    const stored = localStorage.getItem(
      REMEMBERED_CARD_VIEW_STORAGE_KEY_PREFIX + collectionGuid,
    );
    if (!stored) return null;
    const parsed = JSON.parse(stored) as Partial<RememberedCardView>;
    return {
      sortKey: typeof parsed.sortKey === "string" ? parsed.sortKey : null,
      filters: { ...EMPTY_CARD_FILTERS, ...parsed.filters },
    };
  } catch {
    return null;
  }
}

export function storeRememberedCardView(
  collectionGuid: string,
  view: RememberedCardView,
) {
  try {
    localStorage.setItem(
      REMEMBERED_CARD_VIEW_STORAGE_KEY_PREFIX + collectionGuid,
      JSON.stringify(view),
    );
  } catch {
    return;
  }
}
