import type { CardMatchCandidate } from "../interfaces/card-search";

type SameCardCandidate = Pick<
  CardMatchCandidate,
  "lang" | "name" | "setCode" | "collectorNumber"
>;

function printingKeyOf({ setCode, collectorNumber }: SameCardCandidate): string | null {
  return collectorNumber
    ? `${setCode.toLowerCase()}#${collectorNumber.toLowerCase()}`
    : null;
}

export function sameCardAsLeaderFlags(matches: SameCardCandidate[]): boolean[] {
  const flags = matches.map((_, index) => index === 0);
  if (matches.length === 0) return flags;
  const names = new Set<string>();
  const languagesByPrintingKey = new Map<string, Set<string>>();
  const join = (match: SameCardCandidate) => {
    names.add(match.name);
    const key = printingKeyOf(match);
    if (!key) return;
    const languages = languagesByPrintingKey.get(key) ?? new Set<string>();
    languages.add(match.lang);
    languagesByPrintingKey.set(key, languages);
  };
  const isTranslationOfJoined = (match: SameCardCandidate) => {
    const key = printingKeyOf(match);
    const languages = key ? languagesByPrintingKey.get(key) : undefined;
    return !!languages && [...languages].some((lang) => lang !== match.lang);
  };
  join(matches[0]);
  for (let joinedAny = true; joinedAny; ) {
    joinedAny = false;
    matches.forEach((match, index) => {
      if (flags[index]) return;
      if (!names.has(match.name) && !isTranslationOfJoined(match)) return;
      flags[index] = true;
      join(match);
      joinedAny = true;
    });
  }
  return flags;
}
