import { repackDuplicateKey } from "./evaluate-bin";
import { setCardKey } from "./set-completion";
import {
  REPACK_UNIQUE_BY_NAME,
  REPACK_UNIQUE_BY_PRINTING,
} from "./constants/sort-bins.constant";
import type { SourceCard } from "./interfaces/card.interface";
import type {
  CollectionCopyCounts,
  CollectionCopyCountsResponse,
} from "./interfaces/scan-rule-fields.interface";

function printingKeyOf(card: SourceCard): string | null {
  return repackDuplicateKey(card, REPACK_UNIQUE_BY_PRINTING, []);
}

function nameKeyOf(card: SourceCard): string | null {
  return repackDuplicateKey(card, REPACK_UNIQUE_BY_NAME, []);
}

function addTo(counts: Map<string, number>, key: string | null, delta: number) {
  if (key == null) return;
  const next = (counts.get(key) ?? 0) + delta;
  if (next > 0) counts.set(key, next);
  else counts.delete(key);
}

export class CollectionCopyCounter {
  private readonly printingCounts = new Map<string, number>();
  private readonly nameCounts = new Map<string, number>();
  private readonly setCardCounts: Map<string, number> | null;
  private readonly trackedCards = new Map<string, SourceCard>();

  constructor(saved: CollectionCopyCountsResponse) {
    for (const [cardId, count] of saved.printings)
      addTo(this.printingCounts, cardId, count);
    for (const [name, count] of saved.names)
      addTo(this.nameCounts, nameKeyOf({ name }), count);
    this.setCardCounts = saved.setCards ? new Map(saved.setCards) : null;
  }

  countsFor(card: SourceCard): CollectionCopyCounts {
    const printingKey = printingKeyOf(card);
    const nameKey = nameKeyOf(card);
    return {
      printing: printingKey == null ? 0 : (this.printingCounts.get(printingKey) ?? 0),
      name: nameKey == null ? 0 : (this.nameCounts.get(nameKey) ?? 0),
      ...this.setCardCountFor(card),
    };
  }

  countsWithNewCopy(card: SourceCard): CollectionCopyCounts {
    const counts = this.countsFor(card);
    return {
      printing: printingKeyOf(card) == null ? 0 : counts.printing + 1,
      name: nameKeyOf(card) == null ? 0 : counts.name + 1,
      ...(counts.setCard == null ? {} : { setCard: counts.setCard + 1 }),
    };
  }

  track(scanId: string, card: SourceCard) {
    this.untrack([scanId]);
    this.trackedCards.set(scanId, card);
    this.change(card, 1);
  }

  untrack(scanIds: Iterable<string>): [string, SourceCard][] {
    const untracked: [string, SourceCard][] = [];
    for (const scanId of scanIds) {
      const card = this.trackedCards.get(scanId);
      if (!card) continue;
      this.trackedCards.delete(scanId);
      this.change(card, -1);
      untracked.push([scanId, card]);
    }
    return untracked;
  }

  remove(scanId: string, savedCard: SourceCard | undefined) {
    const [untracked] = this.untrack([scanId]);
    if (!untracked && savedCard) this.change(savedCard, -1);
  }

  private setCardCountFor(card: SourceCard): Pick<CollectionCopyCounts, "setCard"> {
    const key = this.setCardCounts && setCardKey(card);
    return key ? { setCard: this.setCardCounts?.get(key) ?? 0 } : {};
  }

  private change(card: SourceCard, delta: number) {
    if (this.setCardCounts) addTo(this.setCardCounts, setCardKey(card), delta);
    addTo(this.printingCounts, printingKeyOf(card), delta);
    addTo(this.nameCounts, nameKeyOf(card), delta);
  }
}
