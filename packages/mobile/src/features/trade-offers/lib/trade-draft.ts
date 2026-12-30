import * as Crypto from "expo-crypto";
import {
  TRADE_OFFER_CARD_QUANTITY_MAX,
  TRADE_OFFER_OFFERED_CARDS_MAX,
  TRADE_OFFER_WANTED_CARDS_MAX,
  type PublicCard,
  type TradeOfferRequest,
} from "@magic-vault/shared";
import type { AddOfferedCardResult, NewOfferedTradeCard, OfferedTradeCard, TradeDraft, TradeLinkRef } from "@/lib/interfaces/trade";

const listeners = new Set<() => void>();
let draft: TradeDraft = { link: null, wanted: [], offered: [] };

function update(next: TradeDraft): void {
  draft = next;
  for (const listener of listeners) listener();
}

export function subscribeToTradeDraft(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readTradeDraft(): TradeDraft {
  return draft;
}

export function startTradeDraft(link: TradeLinkRef): void {
  if (draft.link?.token === link.token && draft.link.guid === link.guid) return;
  update({ link, wanted: [], offered: [] });
}

export function toggleWantedCard(card: PublicCard): void {
  const isWanted = draft.wanted.some((entry) => entry.scanId === card.scanId);
  if (!isWanted && draft.wanted.length >= TRADE_OFFER_WANTED_CARDS_MAX) return;
  update({
    ...draft,
    wanted: isWanted
      ? draft.wanted.filter((entry) => entry.scanId !== card.scanId)
      : [...draft.wanted, card],
  });
}

function findOfferedCard(card: NewOfferedTradeCard): OfferedTradeCard | undefined {
  return draft.offered.find(
    (entry) =>
      entry.gameKey === card.gameKey &&
      entry.lang === card.lang &&
      entry.cardId === card.cardId &&
      entry.condition === card.condition &&
      entry.isFoil === card.isFoil,
  );
}

export function addOfferedCard(card: NewOfferedTradeCard): AddOfferedCardResult {
  const existing = findOfferedCard(card);
  if (existing) {
    if (existing.quantity >= TRADE_OFFER_CARD_QUANTITY_MAX) {
      return { isAdded: false, limit: TRADE_OFFER_CARD_QUANTITY_MAX };
    }
    updateOfferedCard(existing.key, { quantity: existing.quantity + 1 });
    return { isAdded: true };
  }
  if (draft.offered.length >= TRADE_OFFER_OFFERED_CARDS_MAX) {
    return { isAdded: false, limit: TRADE_OFFER_OFFERED_CARDS_MAX };
  }
  update({ ...draft, offered: [...draft.offered, { ...card, key: Crypto.randomUUID(), quantity: 1 }] });
  return { isAdded: true };
}

export function undoOfferedCard(card: NewOfferedTradeCard): void {
  const existing = findOfferedCard(card);
  if (!existing) return;
  if (existing.quantity > 1) updateOfferedCard(existing.key, { quantity: existing.quantity - 1 });
  else removeOfferedCard(existing.key);
}

export function updateOfferedCard(key: string, patch: Partial<OfferedTradeCard>): void {
  update({
    ...draft,
    offered: draft.offered.map((entry) => (entry.key === key ? { ...entry, ...patch } : entry)),
  });
}

export function removeOfferedCard(key: string): void {
  update({ ...draft, offered: draft.offered.filter((entry) => entry.key !== key) });
}

export function clearTradeCards(): void {
  update({ ...draft, wanted: [], offered: [] });
}

export function toOfferedCardInput(card: OfferedTradeCard): TradeOfferRequest["offered"][number] {
  return {
    gameKey: card.gameKey,
    lang: card.lang,
    cardId: card.cardId,
    quantity: card.quantity,
    condition: card.condition,
    isFoil: card.isFoil,
  };
}
