import type { OfferedCardDraft } from "@/lib/interfaces/trade-offers";

export function isSameReceivedCardDraft(draft: OfferedCardDraft, scanned: OfferedCardDraft): boolean {
  return (
    draft.option.gameKey === scanned.option.gameKey &&
    draft.option.lang === scanned.option.lang &&
    draft.option.cardId === scanned.option.cardId &&
    draft.condition === scanned.condition &&
    draft.isFoil === scanned.isFoil &&
    draft.language === scanned.language
  );
}
