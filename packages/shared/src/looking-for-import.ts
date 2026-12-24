import { parseCollectionCsv } from "./collection-csv-import";
import {
  COLLECTION_CSV_IMPORT_MAX_ROWS,
  COLLECTION_CSV_IMPORT_TEXT_MAX_LENGTH,
  COLLECTION_CSV_SEPARATOR_LINE_PATTERN,
} from "./constants/collection-csv-import.constant";
import { composeCsvInventoryRows, parseCsvTable } from "./csv-import";
import type { CollectionCsvImportRow } from "./interfaces/collection-csv-import.interface";
import type { CsvImportMapping } from "./interfaces/csv-import.interface";
import type { LookingForImport } from "./interfaces/looking-for-list.interface";
import { parseDecklistLines } from "./pick-list";

function shortText(value: string | null | undefined): string | null {
  return value?.trim().slice(0, COLLECTION_CSV_IMPORT_TEXT_MAX_LENGTH) || null;
}

function listRow(
  lineNumber: number,
  name: string,
  details: Partial<CollectionCsvImportRow>,
): CollectionCsvImportRow {
  return {
    lineNumber,
    name: name.slice(0, COLLECTION_CSV_IMPORT_TEXT_MAX_LENGTH),
    setCode: shortText(details.setCode),
    setName: shortText(details.setName),
    collectorNumber: shortText(details.collectorNumber),
    catalogId: details.catalogId ?? null,
    quantity: 1,
    isFoil: null,
    condition: null,
    language: details.language ?? null,
    cost: null,
  };
}

function isCsvTable(text: string, hasNameColumn: boolean): boolean {
  const { headers, rows } = parseCsvTable(text);
  if (headers.length < 2 || rows.length === 0) return false;
  return (
    hasNameColumn || (!/^\d+\s*x?\s/i.test(headers[0]) && rows.every((row) => row.length >= 2))
  );
}

export function parseLookingForImport(text: string): LookingForImport {
  const csvText = text.replace(/^\uFEFF/, "").replace(COLLECTION_CSV_SEPARATOR_LINE_PATTERN, "");
  const csv = parseCollectionCsv(csvText);
  if (isCsvTable(csvText, csv.hasNameColumn)) {
    return {
      kind: "csv",
      csvText,
      format: csv.format,
      hasNameColumn: csv.hasNameColumn,
      rows: csv.rows,
      skippedRows: csv.skippedRows,
      unrecognizedLanguages: csv.unrecognizedLanguages ?? [],
      isOverRowLimit: parseCsvTable(csvText).rows.length > COLLECTION_CSV_IMPORT_MAX_ROWS,
    };
  }
  const entries = parseDecklistLines(csvText);
  return {
    kind: entries.length > 0 ? "list" : "empty",
    csvText: "",
    format: "generic",
    hasNameColumn: true,
    rows: entries
      .slice(0, COLLECTION_CSV_IMPORT_MAX_ROWS)
      .map((entry, index) =>
        listRow(index + 1, entry.name, {
          setCode: entry.setCode,
          collectorNumber: entry.collectorNumber,
        }),
      ),
    skippedRows: 0,
    unrecognizedLanguages: [],
    isOverRowLimit: entries.length > COLLECTION_CSV_IMPORT_MAX_ROWS,
  };
}

export function lookingForRowsWithMapping(
  tableRows: string[][],
  mapping: CsvImportMapping,
  parsedRows: CollectionCsvImportRow[],
): CollectionCsvImportRow[] {
  const catalogIdByLine = new Map(parsedRows.map((row) => [row.lineNumber, row.catalogId]));
  return tableRows
    .flatMap((tableRow, index) => {
      const lineNumber = index + 2;
      const [row] = composeCsvInventoryRows([tableRow], mapping).rows;
      return row
        ? [
            listRow(lineNumber, row.name, {
              setCode: row.setCode,
              setName: row.setName,
              collectorNumber: row.collectorNumber,
              language: row.language,
              catalogId: catalogIdByLine.get(lineNumber),
            }),
          ]
        : [];
    })
    .slice(0, COLLECTION_CSV_IMPORT_MAX_ROWS);
}
