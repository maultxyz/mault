import {
  CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
  CARD_PRICE_CHANGE_SORT_FIELD,
  CARD_PRICE_FIELD_PATTERN,
  CARD_PRICE_SORT_CURRENCIES,
  CARD_PRICE_SORT_DEFAULT_SOURCE_BY_CURRENCY,
  CARD_PRICE_SORT_FIELD_ROOT,
  CARD_PRICE_SOURCE_SORT_FIELD_ROOT,
  EUR_CARD_PRICE_FIELD_PATTERN,
} from "./constants/card-price-sort.constant";
import { CARD_DUPLICATES_SORT_FIELD } from "./constants/collection-cards.constant";
import { PRICE_SOURCE_FIELDS, PRICE_SOURCES } from "./constants/price-source.constant";
import { PRICE_SOURCE_DEFINITIONS } from "./constants/price-source-definitions.constant";
import type { FeatureFlagKey } from "./interfaces/feature-flags.interface";
import { isPriceSourceReleased } from "./price-source";
import { SORTABLE_FIELD_TYPES } from "./constants/sort-bins.constant";
import type {
  CardPriceSortCurrency,
  CardPriceSortLabels,
} from "./interfaces/card-price-sort.interface";
import type { PriceSource } from "./interfaces/price-source.interface";
import type { FieldMeta } from "./interfaces/sort-bins.interface";

export function cardPriceSortField(currency: CardPriceSortCurrency): string {
  return `${CARD_PRICE_SORT_FIELD_ROOT}.${currency.toLowerCase()}`;
}

export function cardPriceSourceSortField(source: PriceSource): string {
  return `${CARD_PRICE_SOURCE_SORT_FIELD_ROOT}.${source}`;
}

export function cardPriceSourceSortOf(field: string): PriceSource | null {
  return PRICE_SOURCES.find((source) => cardPriceSourceSortField(source) === field) ?? null;
}

export function sortablePriceSources(
  gameKey: string | null | undefined,
  isFeatureEnabled: (key: FeatureFlagKey) => boolean,
): PriceSource[] {
  if (!isFeatureEnabled("priceSourceSorts")) return [];
  return PRICE_SOURCES.filter((source) => {
    const gameKeys: readonly string[] | null = PRICE_SOURCE_DEFINITIONS[source].gameKeys;
    const coversGame = !gameKey || !gameKeys || gameKeys.includes(gameKey);
    return coversGame && isPriceSourceReleased(source, isFeatureEnabled);
  });
}

export function cardPriceSortCurrencyOf(field: string): CardPriceSortCurrency | null {
  return CARD_PRICE_SORT_CURRENCIES.find((currency) => cardPriceSortField(currency) === field) ?? null;
}

export function isCardPriceField(field: Pick<FieldMeta, "field" | "path">): boolean {
  if (cardPriceSortCurrencyOf(field.field) !== null || cardPriceSourceSortOf(field.field) !== null) return false;
  return CARD_PRICE_FIELD_PATTERN.test(field.path) || CARD_PRICE_FIELD_PATTERN.test(field.field);
}

function cardPriceFieldCurrency(field: FieldMeta): CardPriceSortCurrency {
  return [field.path, field.field, field.label].some((text) => EUR_CARD_PRICE_FIELD_PATTERN.test(text))
    ? "EUR"
    : "USD";
}

function priceSourceCurrency(source: PriceSource): CardPriceSortCurrency {
  return PRICE_SOURCE_FIELDS[source].currency === "EUR" ? "EUR" : "USD";
}

export function cardPriceSortSource(
  currency: CardPriceSortCurrency,
  orgPriceSource: PriceSource,
): PriceSource {
  return priceSourceCurrency(orgPriceSource) === currency
    ? orgPriceSource
    : CARD_PRICE_SORT_DEFAULT_SOURCE_BY_CURRENCY[currency];
}

export function cardSortableFields(
  fieldDefinitions: FieldMeta[],
  orgPriceSource: PriceSource,
  labels: CardPriceSortLabels,
): FieldMeta[] {
  const sortable = fieldDefinitions.filter((field) => SORTABLE_FIELD_TYPES.includes(field.type));
  const firstPriceFieldIndex = sortable.findIndex(isCardPriceField);
  const currencies = new Set<CardPriceSortCurrency>([
    priceSourceCurrency(orgPriceSource),
    ...sortable.filter(isCardPriceField).map(cardPriceFieldCurrency),
  ]);
  const priceSortFields: FieldMeta[] = CARD_PRICE_SORT_CURRENCIES.filter((currency) =>
    currencies.has(currency),
  ).map((currency) => ({
    field: cardPriceSortField(currency),
    path: cardPriceSortField(currency),
    label: labels[currency],
    type: "numeric",
    operators: [],
  }));
  for (const source of PRICE_SOURCES) {
    const label = labels.priceSources?.[source];
    if (!label) continue;
    priceSortFields.push({
      field: cardPriceSourceSortField(source),
      path: cardPriceSourceSortField(source),
      label,
      type: "numeric",
      operators: [],
    });
  }
  if (labels.priceChange) {
    priceSortFields.push({
      field: CARD_PRICE_CHANGE_SORT_FIELD,
      path: CARD_PRICE_CHANGE_SORT_FIELD,
      label: labels.priceChange,
      type: "numeric",
      operators: [],
    });
  }
  if (labels.priceChangeAmount) {
    priceSortFields.push({
      field: CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
      path: CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
      label: labels.priceChangeAmount,
      type: "numeric",
      operators: [],
    });
  }
  const otherFields = sortable.filter((field) => !isCardPriceField(field));
  const insertAt = firstPriceFieldIndex === -1 ? otherFields.length : firstPriceFieldIndex;
  const duplicatesSortFields: FieldMeta[] = labels.duplicates
    ? [
        {
          field: CARD_DUPLICATES_SORT_FIELD,
          path: CARD_DUPLICATES_SORT_FIELD,
          label: labels.duplicates,
          type: "numeric",
          operators: [],
        },
      ]
    : [];
  return [
    ...otherFields.slice(0, insertAt),
    ...priceSortFields,
    ...otherFields.slice(insertAt),
    ...duplicatesSortFields,
  ];
}
