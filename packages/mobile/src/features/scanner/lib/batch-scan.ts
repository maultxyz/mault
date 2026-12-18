import { scanFinishChoices, type ScanFinishChoices } from "@magic-vault/shared";
import type { BatchScanCard } from "@/lib/interfaces/scanner";

export function batchScanFinishChoices(card: BatchScanCard, gameFoilTypes: string[]): ScanFinishChoices | null {
  return scanFinishChoices(card.correctedCard ?? card.outcome?.card, gameFoilTypes, card.foilType);
}

export function batchScanCardNeedsChecking(card: BatchScanCard): boolean {
  if (card.status === "failed") return true;
  if (card.status !== "done" || card.correctedCard) return false;
  return !card.outcome?.card || Boolean(card.outcome.matched?.lowConfidenceMatch);
}

export function canIncludeBatchScanCard(card: BatchScanCard, isRemoveMode: boolean): boolean {
  return card.status === "done" && (!isRemoveMode || !!(card.correctedCard ?? card.outcome?.card));
}
