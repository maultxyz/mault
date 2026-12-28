import {
  countActivePublicCardFilters,
  facetsFollowingSearch,
} from "@/features/public-cards/lib/public-card-filters";
import { EMPTY_PUBLIC_CARD_FILTERS, withoutGameSpecificFilters, type PublicCardFacets } from "@magic-vault/shared";
import { expect, test } from "vitest";

test("filters that only make sense within one game are dropped, the rest stay", () => {
  const filters = withoutGameSpecificFilters({
    ...EMPTY_PUBLIC_CARD_FILTERS,
    sets: ["sv1"],
    rarities: ["rare"],
    colors: ["R"],
    foilTypes: ["Reverse Holofoil"],
    conditions: ["NM"],
    languages: ["en"],
    finish: "foil",
    minPrice: 5,
  });
  expect(filters).toEqual({
    ...EMPTY_PUBLIC_CARD_FILTERS,
    conditions: ["NM"],
    languages: ["en"],
    finish: "foil",
    minPrice: 5,
  });
  expect(countActivePublicCardFilters(filters)).toBe(4);
});

test("options that lead nowhere are hidden, but a ticked one stays so it can be unticked", () => {
  const facets: PublicCardFacets = {
    sets: [
      { code: "blb", name: "Bloomburrow", count: 10 },
      { code: "mh3", name: "Modern Horizons 3", count: 8 },
    ],
    rarities: [
      { key: "mythic", count: 4 },
      { key: "rare", count: 6 },
      { key: "common", count: 8 },
    ],
    colors: [],
    foilTypes: [],
    conditions: [],
    languages: [],
    foilCount: 5,
    nonFoilCount: 13,
  };
  const followed = facetsFollowingSearch(
    facets,
    {
      ...facets,
      sets: [{ code: "mh3", name: "", count: 2 }],
      rarities: [{ key: "rare", count: 2 }],
      foilCount: 0,
      nonFoilCount: 2,
    },
    { ...EMPTY_PUBLIC_CARD_FILTERS, rarities: ["mythic"] },
  );
  expect(followed.sets).toEqual([{ code: "mh3", name: "Modern Horizons 3", count: 2 }]);
  expect(followed.rarities).toEqual([
    { key: "mythic", count: 0 },
    { key: "rare", count: 2 },
  ]);
  expect(followed.foilCount).toBe(0);
});
