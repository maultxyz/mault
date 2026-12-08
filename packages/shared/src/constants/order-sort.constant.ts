export const ORDER_SORT_LINES_MAX = 10_000;

export const ORDER_SORT_CSV_MAX_LENGTH = 2_000_000;

export const ORDER_SORT_FILE_NAME_MAX_LENGTH = 200;

export const ORDER_SORT_CONDITIONS_MAX = 50;

export const ORDER_SORT_PATH_MAX_DEPTH = 12;

export const ORDER_SORT_MIN_SORTING_BINS = 2;

export const ORDER_SORT_MISSING_LINES_SHOWN_MAX = 200;

export const ORDER_SORT_PI_MISSING_LINES_MAX = 50;

export const ORDER_SORT_CSV_HEADERS = {
  name: "Card Name",
  setName: "Set Name",
  rarity: "Rarity",
  number: "Number",
  condition: "Condition",
  quantity: "Quantity",
} as const;

export const ORDER_SORT_NAME_NUMBER_SUFFIX_PATTERN = /\s+-\s+[a-z]*\d+[a-z]*\/[a-z]*\d+[a-z]*$/i;

export const ORDER_SORT_DOUBLE_FACED_SEPARATOR = " // ";

export const ORDER_SORT_NUMBER_MATCH_SCORE = 2;

export const ORDER_SORT_SET_NAME_MATCH_SCORE = 1;
