import type { BulkMoveSelection } from "@/lib/interfaces/cards";

let bulkMoveSelection: BulkMoveSelection | null = null;

export function setBulkMoveSelection(selection: BulkMoveSelection): void {
  bulkMoveSelection = selection;
}

export function readBulkMoveSelection(): BulkMoveSelection | null {
  return bulkMoveSelection;
}
