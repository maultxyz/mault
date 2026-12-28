import type { PublicCardFacetCount, PublicCardFacets, PublicCardFilters } from "@magic-vault/shared";

export function countActivePublicCardFilters(filters: PublicCardFilters): number {
  return (
    filters.sets.length +
    filters.rarities.length +
    filters.colors.length +
    filters.foilTypes.length +
    filters.conditions.length +
    filters.languages.length +
    (filters.finish === "all" ? 0 : 1) +
    (filters.minPrice === null ? 0 : 1) +
    (filters.maxPrice === null ? 0 : 1)
  );
}

function followSearch<T extends { count: number }>(
  options: T[],
  narrowed: T[],
  keyOf: (option: T) => string,
  selected: readonly string[],
): T[] {
  const countByKey = new Map(narrowed.map((option) => [keyOf(option), option.count]));
  return options
    .map((option) => ({ ...option, count: countByKey.get(keyOf(option)) ?? 0 }))
    .filter((option) => option.count > 0 || selected.includes(keyOf(option)));
}

const facetKey = (option: PublicCardFacetCount) => option.key;

export function facetsFollowingSearch(
  facets: PublicCardFacets,
  narrowed: PublicCardFacets,
  filters: PublicCardFilters,
): PublicCardFacets {
  return {
    sets: followSearch(facets.sets, narrowed.sets, (option) => option.code, filters.sets),
    rarities: followSearch(facets.rarities, narrowed.rarities, facetKey, filters.rarities),
    colors: followSearch(facets.colors, narrowed.colors, facetKey, filters.colors),
    foilTypes: followSearch(facets.foilTypes, narrowed.foilTypes, facetKey, filters.foilTypes),
    conditions: followSearch(facets.conditions, narrowed.conditions, facetKey, filters.conditions),
    languages: followSearch(facets.languages, narrowed.languages, facetKey, filters.languages),
    foilCount: narrowed.foilCount,
    nonFoilCount: narrowed.nonFoilCount,
  };
}

export function parsePriceInput(value: string): number | null {
  if (!value.trim()) return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

export function hasPublicCardFilters(filters: PublicCardFilters): boolean {
  return countActivePublicCardFilters(filters) > 0;
}
