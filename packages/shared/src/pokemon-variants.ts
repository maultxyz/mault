import {
  POKEMON_FINISH_PATTERN_LABELS,
  POKEMON_STAMP_JOINER,
  POKEMON_STAMP_LABELS,
} from "./constants/pokemon-variants.constant";

function capitalizedWords(key: string): string {
  return key
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function pokemonFinishPatternLabel(pattern: string): string {
  return POKEMON_FINISH_PATTERN_LABELS[pattern] ?? capitalizedWords(pattern);
}

export function pokemonStampLabel(stampKeys: string[]): string {
  return stampKeys
    .map((key) => POKEMON_STAMP_LABELS[key] ?? capitalizedWords(key))
    .join(POKEMON_STAMP_JOINER);
}
