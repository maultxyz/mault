import type { CsvImportField } from "../interfaces/csv-import.interface";
import type { PickImportFormValues } from "../schemas/pick-import.schema";

export const ORDER_PULL_SHEET_HEADERS = [
  "Location",
  "Position",
  "Collection",
  "Bin",
  "Card",
  "Set",
  "Number",
  "Condition",
  "Language",
  "Foil",
  "Order",
  "Order bin",
] as const;

export const PICK_IMPORT_STEPS = ["source", "columns", "review"] as const;
export const PICK_IMPORT_CREATE_MODES = ["together", "separate"] as const;
export const PICK_IMPORT_COMPOSITIONS = [
  "reference",
  "master-detail",
  "single",
] as const;
export const PICK_IMPORT_FIELDS = [
  "name",
  "tcgplayerId",
  "tcgplayerSkuId",
  "cardmarketId",
  "quantity",
  "orderRef",
  "setCode",
  "setName",
  "collectorNumber",
  "condition",
  "foil",
  "language",
  "unitPrice",
] as const satisfies readonly CsvImportField[];
export const PICK_IMPORT_NO_COLUMN = "none";
export const PICK_IMPORT_DEFAULT_VALUES: PickImportFormValues = {
  text: "",
  createMode: "together",
  salesChannel: null,
  pickName: "",
  orderNames: [],
};

export const CSV_IMPORT_BUILT_IN_TEMPLATE_PREFIX = "builtin:";
export const CSV_IMPORT_SAMPLE_VALUE_COUNT = 3;
