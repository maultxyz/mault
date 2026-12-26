import { addScannedReceivedTradeCard, IN_PERSON_TRADE_GIVEN_CARDS_MAX, removeScannedReceivedTradeCard } from "@magic-vault/shared";
import { EMPTY_IN_PERSON_TRADE_DRAFT } from "@/lib/constants/trade";
import type { InPersonTradeDraft, OfferedTradeCard } from "@/lib/interfaces/trade";
import type { InPersonGivenTradeCard } from "@/lib/interfaces/trade-offers";

const listeners = new Set<() => void>();
let draft: InPersonTradeDraft = EMPTY_IN_PERSON_TRADE_DRAFT;

function update(patch: Partial<InPersonTradeDraft>): void {
  draft = { ...draft, ...patch };
  for (const listener of listeners) listener();
}

function isSameReceivedCard(card: OfferedTradeCard, scanned: OfferedTradeCard): boolean {
  return (
    card.gameKey === scanned.gameKey &&
    card.lang === scanned.lang &&
    card.cardId === scanned.cardId &&
    card.condition === scanned.condition &&
    card.isFoil === scanned.isFoil &&
    card.language === scanned.language
  );
}

export function subscribeToInPersonTradeDraft(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readInPersonTradeDraft(): InPersonTradeDraft {
  return draft;
}

export function resetInPersonTradeDraft(): void {
  update(EMPTY_IN_PERSON_TRADE_DRAFT);
}

export function setReceiveCollectionGuid(receiveCollectionGuid: string): void {
  if (receiveCollectionGuid !== draft.receiveCollectionGuid) update({ receiveCollectionGuid, received: [] });
}

export function addGivenTradeCard(card: InPersonGivenTradeCard): boolean {
  if (draft.given.some((item) => item.scanId === card.scanId)) return true;
  if (draft.given.length >= IN_PERSON_TRADE_GIVEN_CARDS_MAX) return false;
  update({ given: [...draft.given, card] });
  return true;
}

export function removeGivenTradeCard(scanId: string): void {
  update({ given: draft.given.filter((item) => item.scanId !== scanId) });
}

export function setReceivedTradeCards(change: (current: OfferedTradeCard[]) => OfferedTradeCard[]): void {
  update({ received: change(draft.received) });
}

export function addScannedReceivedCard(card: OfferedTradeCard): boolean {
  const { cards, isAdded } = addScannedReceivedTradeCard(draft.received, card, isSameReceivedCard);
  if (isAdded) update({ received: cards });
  return isAdded;
}

export function undoScannedReceivedCard(card: OfferedTradeCard): void {
  update({ received: removeScannedReceivedTradeCard(draft.received, card, isSameReceivedCard) });
}
