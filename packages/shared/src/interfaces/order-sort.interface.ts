import type { Result } from "./result.interface";
import type { BinSet } from "./sort-bins.interface";

export interface OrderSortLine {
  position: number;
  name: string;
  setName: string;
  number: string;
  rarity: string;
  condition: string;
  quantity: number;
  gameKey: string | null;
}

export interface OrderSortList {
  fileName: string;
  importedAt: string;
  lines: OrderSortLine[];
}

export type OrderSortParsedLine = Omit<OrderSortLine, "gameKey">;

export type OrderSortCsvParseResult =
  | { success: true; lines: OrderSortParsedLine[]; skipped: number }
  | { success: false; error: "missingHeaders" | "noLines" | "tooManyLines" };

export interface OrderSortSection {
  condition: string;
  lineCount: number;
  cardCount: number;
}

export interface OrderSortLineRange {
  first: number;
  last: number;
}

export interface OrderSortGroup {
  binNumber: number;
  firstPosition: number;
  lastPosition: number;
  firstName: string;
  lastName: string;
  lineCount: number;
  cardCount: number;
}

export interface OrderSortPass {
  path: number[];
  lineCount: number;
  cardCount: number;
  firstPosition: number;
  lastPosition: number;
  sectionCardCount: number;
  groups: OrderSortGroup[];
  parentGroupCount: number | null;
}

export interface OrderSortMissingLine {
  line: OrderSortLine;
  missing: number;
}

export interface OrderSortProgress {
  scannedCount: number;
  expectedCount: number;
  missingCount: number;
  missingLines: OrderSortMissingLine[];
}

export type OrderSortUnexpectedReason = "notOnList" | "allCopiesScanned";

export type OrderSortCardResolution =
  | { kind: "line"; line: OrderSortLine; binNumber: number }
  | { kind: "unexpected"; reason: OrderSortUnexpectedReason };

export interface OrderSortConfig {
  isOrderSortMode: boolean;
  orderSortPath?: number[];
  orderSortConditions?: string[];
  csv?: string;
  fileName?: string;
}

export type OrderSortSaveErrorCode =
  | "missingHeaders"
  | "noLines"
  | "tooManyLines"
  | "tooLarge"
  | "invalidRequest"
  | "notFound"
  | "disabled"
  | "upgradeRequired";

export type OrderSortSaveResult = Result<BinSet[]> & {
  errorCode?: OrderSortSaveErrorCode;
};
