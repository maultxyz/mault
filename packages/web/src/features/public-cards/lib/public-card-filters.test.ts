import { countActivePublicCardFilters } from "@/features/public-cards/lib/public-card-filters";
import { EMPTY_PUBLIC_CARD_FILTERS, withoutGameSpecificFilters } from "@magic-vault/shared";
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
