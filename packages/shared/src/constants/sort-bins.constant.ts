import type {
  BinHeightPreset,
  BinRuleGroup,
  ConditionOperator,
  DefaultBinInit,
  FieldType,
} from "../interfaces/sort-bins.interface";

export const SET_NAME_MAX_LENGTH = 50;
export const SET_DESCRIPTION_MAX_LENGTH = 1000;
export const PRESET_STAGE_PATH_SEPARATOR = " \u203a ";
export const COUNT_OPERATORS: ConditionOperator[] = [
  "count_equals",
  "count_gt",
  "count_lt",
];
export const CONDITION_STRING_MAX_LENGTH = 200;
export const CONDITION_NUMERIC_MAX = 100_000;
export const CONDITION_VALUE_NUMERIC_MAX = 99_999_999;
export const OVERRIDE_PRIORITY_MAX = 100;
export const LOW_MATCH_PERCENT_MAX = 100;

export const UNLIMITED_BIN_HEIGHT = 0;

export const BIN_HEIGHT_PRESETS: BinHeightPreset[] = [
  { key: "small", height: 60 },
  { key: "medium", height: 113 },
  { key: "large", height: 187 },
  { key: "xlarge", height: 250 },
  { key: "xxlarge", height: 350 },
  { key: "unlimited", height: UNLIMITED_BIN_HEIGHT },
];

export const DEFAULT_BIN_HEIGHT = BIN_HEIGHT_PRESETS[0].height;

export const CUSTOM_BIN_SIZE_KEY = "custom";
export const CUSTOM_BIN_HEIGHT_MIN_MM = 1;
export const CUSTOM_BIN_HEIGHT_MAX_MM = 1000;

export const DEFAULT_CARD_THICKNESS_MM = 0.3;
export const ALPHABET_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const ALPHABET_PREFIX_MAX_LENGTH = 10;
export const ALPHABET_MIN_SORTING_BINS = 2;
export const ALPHABET_IGNORED_WORDS_MAX = 10;
export const ALPHABET_IGNORED_WORD_MAX_LENGTH = 30;

export const SORTABLE_FIELD_TYPES: FieldType[] = ["string", "numeric", "enum", "boolean", "date"];

export const AUTO_ASSIGN_EXCLUDED_FIELD_TYPES: FieldType[] = ["numeric", "date"];

export const RULE_DATE_PATTERN = /^(\d{4})[-/](\d{2})[-/](\d{2})(?:$|[T\s])/;
export const RULE_TRUE_TEXT_VALUES = ["true", "yes", "1"];
export const RULE_FALSE_TEXT_VALUES = ["false", "no", "0"];

export function createDefaultCatchAllOnlyBins(
  binCount: number,
): DefaultBinInit[] {
  return Array.from({ length: binCount }, (_, i) => ({
    binNumber: i + 1,
    isCatchAll: i === binCount - 1,
    rules: {
      id: crypto.randomUUID(),
      combinator: "and" as const,
      conditions: [],
    } satisfies BinRuleGroup,
  }));
}

export const REPACK_UNIQUE_BY_PRINTING = "$printing";
export const REPACK_UNIQUE_BY_NAME = "$name";
export const REPACK_ALLOWED_DUPLICATES_MAX = 99;

export const SCAN_ONLY_DEFAULT_BIN = 7;

export const MULTI_VALUE_OPERATORS: ConditionOperator[] = [
  "in",
  "not_in",
  "contains_any",
  "contains_all",
  "contains_none",
];

export const RULE_ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/;

export const PRESET_PASS_SOURCES = ["empty", "copy", "existing"] as const;
