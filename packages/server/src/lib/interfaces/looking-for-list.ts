import type { CollectionCsvUnmatchedRow, LookingForCardRef } from "@magic-vault/shared";
import type { db, Transaction } from "../../db";

export type LookingForRunner = Transaction | typeof db;

export interface LookingForCardRow extends LookingForCardRef {
  position: number;
  createdAt: Date;
  mostWantedRank: number | null;
}

export interface LookingForCardRowsPage {
  rows: LookingForCardRow[];
  total: number;
}

export interface LookingForCsvMatches {
  refs: LookingForCardRef[];
  unmatchedRowCount: number;
  unmatchedRows: CollectionCsvUnmatchedRow[];
}
