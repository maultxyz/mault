import { LANGUAGE_LABELS } from "./constants/card-language.constant";
import {
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  TRADE_OFFER_CARD_QUANTITY_MAX,
} from "./constants/trade-offers.constant";
import { resolveScanFoilType } from "./foil-detection";
import type { PlayingCard } from "./interfaces/card.interface";
import type {
  AddedInPersonTradeCard,
  InPersonTradeGivenCopy,
  InPersonTradeGivenCopyChoice,
  ScannedTradeCardFinishInput,
} from "./interfaces/in-person-trade-scan.interface";
import type { MatchedScanDetails } from "./interfaces/scanner.interface";
import { ownedCardSearchSubtitle } from "./trade-offer-card-option";

export function chooseInPersonTradeGivenCopy(copies: InPersonTradeGivenCopy[]): InPersonTradeGivenCopyChoice {
  if (copies.length === 0) return { kind: "not-owned" };
  const samePrinting = copies.filter((copy) => copy.isSamePrinting);
  if (samePrinting.length === 1) return { kind: "add", copy: samePrinting[0] };
  return { kind: "choose", copies: samePrinting.length > 0 ? samePrinting : copies };
}

export function inPersonTradeGivenCopySubtitle(copy: InPersonTradeGivenCopy, foilLabel: string): string {
  return [
    ownedCardSearchSubtitle(copy, copy.foilType ?? foilLabel),
    copy.stamp,
    copy.condition,
    copy.language ? (LANGUAGE_LABELS[copy.language] ?? copy.language) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function isScannedTradeCardFoil(
  card: PlayingCard,
  matched: MatchedScanDetails | null,
  { gameKey, fallbackFoilTypes, isFoilStarDetectionEnabled }: ScannedTradeCardFinishInput,
): boolean {
  return (
    resolveScanFoilType({
      card,
      sessionFoilType: null,
      foilDetection: null,
      fallbackFoilTypes,
      gameKey,
      printedFoilMarker: matched?.diagnostics.printedFoilMarker,
      isFoilStarDetectionEnabled,
    }) !== null
  );
}

export function addScannedReceivedTradeCard<T extends { quantity: number }>(
  cards: T[],
  scanned: T,
  isSameCard: (card: T, scanned: T) => boolean,
): AddedInPersonTradeCard<T> {
  const existingIndex = cards.findIndex(
    (card) => card.quantity < TRADE_OFFER_CARD_QUANTITY_MAX && isSameCard(card, scanned),
  );
  if (existingIndex >= 0) {
    return {
      cards: cards.map((card, index) =>
        index === existingIndex ? { ...card, quantity: card.quantity + 1 } : card,
      ),
      isAdded: true,
    };
  }
  if (cards.length >= IN_PERSON_TRADE_RECEIVED_CARDS_MAX) return { cards, isAdded: false };
  return { cards: [...cards, { ...scanned, quantity: 1 }], isAdded: true };
}

export function removeScannedReceivedTradeCard<T extends { quantity: number }>(
  cards: T[],
  scanned: T,
  isSameCard: (card: T, scanned: T) => boolean,
): T[] {
  const lastIndex = cards.map((card) => isSameCard(card, scanned)).lastIndexOf(true);
  if (lastIndex < 0) return cards;
  return cards.flatMap((card, index) => {
    if (index !== lastIndex) return [card];
    return card.quantity > 1 ? [{ ...card, quantity: card.quantity - 1 }] : [];
  });
}

export function defaultReceiveCollection<T extends { guid: string; game?: { key: string } | null }>(
  collections: T[],
  preferred: T | null,
): T | null {
  if (preferred?.game) return preferred;
  return collections.find((collection) => collection.game) ?? null;
}
