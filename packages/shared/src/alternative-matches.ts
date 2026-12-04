import type { ScannedCard } from "./interfaces/scanner.interface";

export function alternativeMatchCountOf(
  entry: Pick<ScannedCard, "alternativeMatches" | "alternativeMatchCount">,
): number {
  return entry.alternativeMatches?.length ?? entry.alternativeMatchCount ?? 0;
}

export function hasAlternativeMatches(
  entry: Pick<ScannedCard, "alternativeMatches" | "alternativeMatchCount">,
): boolean {
  return alternativeMatchCountOf(entry) > 0;
}

