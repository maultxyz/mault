export const TOKEN_PAIRING_LAYOUTS: ReadonlySet<string> = new Set(["token", "emblem"]);
export const TOKEN_PAIRING_SET_CODE_PREFIX = "t";
export const TOKEN_PAIRING_RELEASE_WINDOW_MS = 45 * 24 * 60 * 60 * 1000;
export const TOKEN_PAIRING_PRODUCT_NAME_PATTERN =
  /^(.+?)\s+\/\/\s+(.+?)(?:\s+token)?(?:\s+doubled?[-\s]sided)?\s+token(?:\s+\(([^)]+)\))?$/i;
export const TOKEN_PAIRING_PRODUCT_NUMBER_PATTERN = /^\s*([^/\s]+)\s*\/\/\s*([^/\s]+)\s*$/;
export const TOKEN_PAIRING_NUMBER_TAG_PATTERN = /\s*\(\d+\)/g;
export const TOKEN_PAIRING_TAG_PATTERN = /\s*\([^)]*\)/g;
export const TOKEN_PAIRING_NAME_WORDS_TO_IGNORE_PATTERN = /\b(?:token|emblem)\b/gi;
export const TOKEN_PAIRING_CARDMARKET_NAME_SEPARATOR_PATTERN = /\s*\/\/\s*|\s+\/\s+/;
export const TOKEN_BACK_GAME_KEYS = ["mtg"];
