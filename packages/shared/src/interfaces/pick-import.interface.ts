import type { PICK_IMPORT_CREATE_MODES, PICK_IMPORT_STEPS } from "../constants/pick-import.constant";
import type { OrderSource, PickWalkEntry } from "./business.interface";
import type {
  ComposedCsvOrder,
  CsvImportComposition,
  CsvImportMapping,
} from "./csv-import.interface";

export type CsvImportTemplateType = "orders" | "picks" | "inventory";

export interface ImportTemplateRow {
  guid: string;
  name: string;
  type: string;
  mapping: CsvImportMapping;
  createdAt: string;
  updatedAt: string;
}

export type PickImportStep = (typeof PICK_IMPORT_STEPS)[number];
export type PickImportCreateMode = (typeof PICK_IMPORT_CREATE_MODES)[number];

export interface PickImportRequestOptions {
  orders: ComposedCsvOrder[];
  composition: CsvImportComposition;
  createMode: PickImportCreateMode;
  pickName: string;
  source: OrderSource;
  fallbackName: (index: number) => string;
  batchName: (count: number) => string;
}

export interface PickSortGroup {
  key: string;
  orderGuid: string;
  orderName: string;
  orderRef: string | null;
  binNumber: number | null;
  picked: PickWalkEntry[];
  total: number;
}
