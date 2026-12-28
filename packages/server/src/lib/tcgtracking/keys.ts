import {
  POKEMON_ENERGY_TYPE_LETTERS,
  POKEMON_ENERGY_TYPE_PATTERN,
  TCGTRACKING_MISSPELLED_WORD_MIN_LENGTH,
  TCGTRACKING_PRODUCT_NUMBER_SUFFIX_PATTERN,
} from "../constants/tcgtracking";
import type {
  TcgtrackingGameConfig,
  TcgtrackingProduct,
} from "../interfaces/tcgtracking";

export function collectorNumberKey(number: string): string {
  const head = number.split("/")[0].trim().toUpperCase();
  return /^\d+$/.test(head) ? String(Number(head)) : head;
}

export function printedCollectorNumber(number: string | null): string {
  return (number ?? "").split("/")[0].trim();
}

export function cardNameKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function baseCardNameKey(name: string): string {
  return cardNameKey(
    name
      .replace(/\([^)]*\)/g, " ")
      .replace(/\s+-\s+[A-Za-z]*\d+[A-Za-z]?\/\d+.*$/, ""),
  );
}

export function pokemonAbbreviatedNameKey(nameKey: string): string {
  return nameKey.replace(
    POKEMON_ENERGY_TYPE_PATTERN,
    (energyType) => POKEMON_ENERGY_TYPE_LETTERS[energyType],
  );
}

function differsByOneLetter(word: string, otherWord: string): boolean {
  const [shorter, longer] =
    word.length <= otherWord.length ? [word, otherWord] : [otherWord, word];
  if (
    shorter.length < TCGTRACKING_MISSPELLED_WORD_MIN_LENGTH ||
    longer.length - shorter.length > 1 ||
    /\d/.test(longer)
  ) {
    return false;
  }
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index++;
  return (
    shorter.slice(longer.length === shorter.length ? index + 1 : index) ===
    longer.slice(index + 1)
  );
}

export function isMisspellingOfCardName(nameKey: string, otherNameKey: string): boolean {
  const words = nameKey.split(" ");
  const otherWords = otherNameKey.split(" ");
  if (words.length !== otherWords.length) return false;
  const differing = words.flatMap((word, index) =>
    word === otherWords[index] ? [] : [[word, otherWords[index]] as const],
  );
  return differing.length === 1 && differsByOneLetter(...differing[0]);
}

export function cardNameKeysAgree(nameKey: string, otherNameKey: string): boolean {
  if (!nameKey || !otherNameKey) return false;
  if (nameKey === otherNameKey) return true;
  const words = new Set(nameKey.split(" "));
  const otherWords = new Set(otherNameKey.split(" "));
  const [fewer, more] = words.size <= otherWords.size ? [words, otherWords] : [otherWords, words];
  return [...fewer].every((word) => more.has(word));
}

export function setNameKey(setName: string): string {
  return cardNameKey(setName.replace(/\bfirst\b/gi, "1st")).replaceAll(" ", "");
}

export function setCodeKey(setCode: string): string {
  return setCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export function comparableProductName(
  config: TcgtrackingGameConfig,
  product: TcgtrackingProduct,
): string {
  const name = product.name.replace(
    TCGTRACKING_PRODUCT_NUMBER_SUFFIX_PATTERN,
    "",
  );
  return config.comparableProductName?.(name) ?? name;
}
