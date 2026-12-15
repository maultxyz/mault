export const CUSTOM_EXPORT_FORMAT_PREFIX = "custom:";

export const CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH = 80;

export const CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH = 100;

export const CSV_EXPORT_TEMPLATE_COLUMNS_MAX = 60;

export const CSV_EXPORT_TEMPLATE_FIELD_KEY_MAX_LENGTH = 200;

export const CSV_EXPORT_COLUMN_SOURCES = ["copy", "field"] as const;

export const CSV_EXPORT_COPY_COLUMN_KEYS = [
  "quantity",
  "name",
  "setCode",
  "setName",
  "collectorNumber",
  "rarity",
  "finish",
  "foil",
  "condition",
  "language",
  "stamp",
  "price",
  "storageLocation",
  "binNumber",
  "cardId",
] as const;

export const CSV_EXPORT_COPY_COLUMN_DEFAULT_HEADERS = {
  quantity: "Quantity",
  name: "Name",
  setCode: "Set",
  setName: "Set Name",
  collectorNumber: "Card Number",
  rarity: "Rarity",
  finish: "Finish",
  foil: "Foil",
  condition: "Condition",
  language: "Language",
  stamp: "Stamp",
  price: "Price",
  storageLocation: "Storage Location",
  binNumber: "Bin",
  cardId: "Card ID",
} as const;

export const DEFAULT_CSV_EXPORT_TEMPLATE_COPY_COLUMNS = [
  "quantity",
  "name",
  "setCode",
  "collectorNumber",
  "finish",
  "condition",
  "price",
] as const;
