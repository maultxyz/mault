import type { CardGridTile, GroupedScannedCard } from "@magic-vault/shared";

export const groupedCardKey = (entry: GroupedScannedCard) => entry.scanId;

export const groupedCardScanIds = (entry: GroupedScannedCard) => entry.scanIds;

export const gridTileSelectionKey = (tile: CardGridTile) => {
  if (tile.kind === "card") return groupedCardKey(tile.entry);
  if (tile.kind === "unmatched") return `unmatched:${tile.entry.scanId}`;
  return `more-unmatched:${tile.position}`;
};
