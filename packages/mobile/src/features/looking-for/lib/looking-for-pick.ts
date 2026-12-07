import { canAddLookingForCard, lookingForCardKey, type LookingForCard } from "@magic-vault/shared";
import type { LookingForPick } from "@/lib/interfaces/looking-for";

const listeners = new Set<() => void>();
let pick: LookingForPick = { cards: [] };

function update(next: LookingForPick): void {
  pick = next;
  for (const listener of listeners) listener();
}

export function subscribeToLookingForPick(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readLookingForPick(): LookingForPick {
  return pick;
}

export function startLookingForPick(cards: LookingForCard[]): void {
  update({ cards });
}

export function toggleLookingForCard(card: LookingForCard): void {
  const key = lookingForCardKey(card);
  if (pick.cards.some((picked) => lookingForCardKey(picked) === key)) {
    update({ cards: pick.cards.filter((picked) => lookingForCardKey(picked) !== key) });
    return;
  }
  if (!canAddLookingForCard(pick.cards, card)) return;
  update({ cards: [...pick.cards, card] });
}
