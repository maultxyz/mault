import type { PlayingCard } from "./interfaces/card.interface";
import type { CollectionCsvImportRow } from "./interfaces/collection-csv-import.interface";

export function fixCollectionCsvRow(
  rows: readonly CollectionCsvImportRow[],
  lineNumber: number,
  card: PlayingCard,
): CollectionCsvImportRow[] {
  return rows.map((row) =>
    row.lineNumber === lineNumber
      ? {
          ...row,
          name: card.name,
          catalogId: card.id,
          setCode: card.set ?? null,
          setName: card.setName ?? null,
          collectorNumber: card.collectorNumber ?? null,
        }
      : row,
  );
}
