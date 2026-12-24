import {
  COLLECTION_CSV_IMPORT_UNMATCHED_ROWS_MAX,
  withoutRepeatedLookingForCards,
  type LookingForCardRef,
  type LookingForCsvImportRequest,
} from "@magic-vault/shared";
import { db } from "../db";
import { findLanguagePrintings, languagePrintingKey } from "./card-search/language-printing";
import { resolveCardSearchForGame } from "./card-search/resolve";
import { resolveCollectionCsvRows } from "./collection-csv-import";
import type { LookingForCsvMatches } from "./interfaces/looking-for-list";

export function lookingForCsvMatches(
  { gameKey, lang, rows }: LookingForCsvImportRequest,
  cardIdByLine: ReadonlyMap<number, string>,
  languagePrintings: ReadonlyMap<string, { id: string }>,
): LookingForCsvMatches {
  const refs: LookingForCardRef[] = [];
  const unmatchedRows: LookingForCsvMatches["unmatchedRows"] = [];
  for (const row of rows) {
    const cardId = cardIdByLine.get(row.lineNumber);
    if (!cardId) {
      const { lineNumber, name, setCode, collectorNumber, quantity } = row;
      unmatchedRows.push({ lineNumber, name, setCode, collectorNumber, quantity });
      continue;
    }
    const printing = row.language
      ? languagePrintings.get(languagePrintingKey({ cardId, language: row.language }))
      : undefined;
    refs.push(
      printing && row.language
        ? { gameKey, lang: row.language, cardId: printing.id }
        : { gameKey, lang, cardId },
    );
  }
  return {
    refs: withoutRepeatedLookingForCards(refs),
    unmatchedRowCount: unmatchedRows.length,
    unmatchedRows: unmatchedRows.slice(0, COLLECTION_CSV_IMPORT_UNMATCHED_ROWS_MAX),
  };
}

export async function resolveLookingForCsvImport(
  request: LookingForCsvImportRequest,
): Promise<LookingForCsvMatches | null> {
  const { gameKey, lang, rows } = request;
  const resolved = resolveCardSearchForGame(gameKey, lang);
  if (!resolved) return null;
  const cardIdByLine = await resolveCollectionCsvRows(resolved, rows);
  const languagePrintings = await findLanguagePrintings(
    db,
    gameKey,
    lang,
    rows.flatMap((row) => {
      const cardId = cardIdByLine.get(row.lineNumber);
      return cardId && row.language ? [{ cardId, language: row.language }] : [];
    }),
  );
  return lookingForCsvMatches(request, cardIdByLine, languagePrintings);
}
