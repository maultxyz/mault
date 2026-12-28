import { isCardPriceField } from "./card-price-sort";
import {
  CARD_FIELD_CONDITIONS_MAX,
  DEFAULT_CARD_COLOR_MATCH,
  EMPTY_CARD_FILTERS,
} from "./constants/collection-cards.constant";
import { isRuleConditionIncomplete } from "./rule-builder";
import type { CardFilters } from "./interfaces/collection-cards.interface";
import type { BinCondition, FieldMeta } from "./interfaces/sort-bins.interface";

export function cardFilterableFields(fieldDefinitions: FieldMeta[]): FieldMeta[] {
  return fieldDefinitions.filter(
    (field) =>
      !field.isDeprecated &&
      !field.path.startsWith("$") &&
      field.operators.length > 0 &&
      !isCardPriceField(field),
  );
}

export function completeCardFieldConditions(conditions: BinCondition[] | undefined): BinCondition[] {
  return (conditions ?? [])
    .filter((condition) => condition.field !== "" && !isRuleConditionIncomplete(condition))
    .slice(0, CARD_FIELD_CONDITIONS_MAX);
}

export function cardFiltersForRequest(filters: CardFilters): CardFilters {
  const { colorMatch, fieldConditions, ...rest } = filters;
  const conditions = completeCardFieldConditions(fieldConditions);
  return {
    ...rest,
    ...(colorMatch && colorMatch !== DEFAULT_CARD_COLOR_MATCH && filters.colors.length > 0 ? { colorMatch } : {}),
    ...(conditions.length > 0 ? { fieldConditions: conditions } : {}),
  };
}

export function countActiveCardFilters(filters: CardFilters): number {
  return countActiveBasicCardFilters(filters) + countActiveAdvancedCardFilters(filters);
}

export function hasActiveAdvancedCardFilters(filters: CardFilters): boolean {
  return countActiveAdvancedCardFilters(filters) > 0 || cardFiltersForRequest(filters).colorMatch !== undefined;
}

export function countActiveBasicCardFilters(filters: CardFilters): number {
  return (
    filters.colors.length +
    filters.rarities.length +
    filters.sets.length +
    (filters.finish === EMPTY_CARD_FILTERS.finish ? 0 : 1) +
    (filters.minPrice === null ? 0 : 1) +
    (filters.maxPrice === null ? 0 : 1)
  );
}

export function countActiveAdvancedCardFilters(filters: CardFilters): number {
  return (
    filters.bins.length +
    filters.foilTypes.length +
    filters.conditions.length +
    filters.languages.length +
    completeCardFieldConditions(filters.fieldConditions).length +
    (filters.needsAttention ? 1 : 0) +
    (filters.hideDownloaded ? 1 : 0) +
    (filters.minMatchPercent > 0 ? 1 : 0) +
    (filters.intakeLotGuid ? 1 : 0) +
    (filters.marketplaceListing ? 1 : 0) +
    (filters.listingReadiness ? 1 : 0)
  );
}
