import { cardIdOfRow } from "../card-match-search";
import type { CardMatchSegment } from "../interfaces/card-match-index";

function randomDistinctRows(rowCount: number, sampleSize: number): number[] {
  if (rowCount <= sampleSize) {
    const rows = Array.from({ length: rowCount }, (_, row) => row);
    for (let index = rows.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [rows[index], rows[swapIndex]] = [rows[swapIndex], rows[index]];
    }
    return rows;
  }
  const rows = new Set<number>();
  while (rows.size < sampleSize) rows.add(Math.floor(Math.random() * rowCount));
  return [...rows];
}

export function sampleCardIdsFromSegment(
  segment: CardMatchSegment,
  sampleSize: number,
): string[] {
  return randomDistinctRows(segment.rowCount, sampleSize).map((row) =>
    cardIdOfRow(segment, row),
  );
}
