import type { BatchScanCard } from "@/lib/interfaces/scanner";

export function canIncludeBatchScanCard(card: BatchScanCard, isRemoveMode: boolean): boolean {
  return card.status === "done" && (!isRemoveMode || !!(card.correctedCard ?? card.outcome?.card));
}
