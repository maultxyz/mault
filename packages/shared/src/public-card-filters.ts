import type { PublicCardFilters } from "./interfaces/public-cards.interface";

export function withoutGameSpecificFilters(filters: PublicCardFilters): PublicCardFilters {
  return { ...filters, sets: [], rarities: [], colors: [], foilTypes: [] };
}
