import {
  cardSortableFields,
  cardSortDirectionForField,
  DEFAULT_CARD_SORT,
  nextCardSortKeyForField,
  nextThenCardSortKeyForField,
  offersThenCardSort,
  primaryCardSortKey,
  thenCardSortDirectionForField,
  cardSortKeyField,
  type CardSortDirection,
  type CollectionCardsQuery,
  type FieldMeta,
  isScanTimelineGrouping,
  type PriceSource,
  priceSourceName,
} from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { COLLECTION_SCAN_TIMELINE_KEY } from "@/lib/constants/collections";
import type { CardSortOption, CollectionCardsQueryInput, CollectionScanTimeline } from "@/lib/interfaces/collections";
import { readKv } from "@/lib/storage/kv";

export function readStoredCollectionScanTimeline(): CollectionScanTimeline {
  const stored = readKv(COLLECTION_SCAN_TIMELINE_KEY);
  return isScanTimelineGrouping(stored) ? stored : "off";
}

export function buildCollectionCardsQuery({
  search,
  sort,
  filters,
  grouped,
  scanTimeline,
  conditionScale,
}: CollectionCardsQueryInput): CollectionCardsQuery {
  const isTimeline = scanTimeline !== "off";
  return {
    search,
    sort: isTimeline ? null : sort,
    filters,
    grouped: isTimeline ? false : grouped,
    ...(conditionScale === "cardmarket" ? { conditionScale } : {}),
  };
}

function sortFieldLabel(field: FieldMeta, direction: CardSortDirection | null, t: TFunction): string {
  if (direction === "asc") return t("collection.sort.ascending", { field: field.label });
  if (direction === "desc") return t("collection.sort.descending", { field: field.label });
  return field.label;
}

function collectionSortableFields(
  fieldDefinitions: FieldMeta[],
  priceSource: PriceSource,
  t: TFunction,
  includesPriceChangeSort: boolean,
  includesDuplicatesSort: boolean,
  priceSortSources: readonly PriceSource[],
): FieldMeta[] {
  return cardSortableFields(fieldDefinitions, priceSource, {
    USD: t("collection.sort.priceUsd"),
    EUR: t("collection.sort.priceEur"),
    priceSources: Object.fromEntries(
      priceSortSources.map((source) => [source, t("collection.sort.priceSource", { source: priceSourceName(source) })]),
    ),
    priceChange: includesPriceChangeSort ? t("collection.sort.priceChange") : undefined,
    priceChangeAmount: includesPriceChangeSort ? t("collection.sort.priceChangeAmount") : undefined,
    duplicates: includesDuplicatesSort ? t("collection.sort.duplicates") : undefined,
  });
}

export function cardSortOptions(
  fieldDefinitions: FieldMeta[],
  defaultSortLabel: string,
  selectedSort: string | null,
  priceSource: PriceSource,
  t: TFunction,
  includesPriceChangeSort = false,
  includesDuplicatesSort = false,
  priceSortSources: readonly PriceSource[] = [],
): CardSortOption[] {
  return [
    {
      key: DEFAULT_CARD_SORT,
      label: defaultSortLabel,
      selected: primaryCardSortKey(selectedSort) === null,
      sortKeyOnPress: DEFAULT_CARD_SORT,
    },
    ...collectionSortableFields(fieldDefinitions, priceSource, t, includesPriceChangeSort, includesDuplicatesSort, priceSortSources).map(
      (field) => {
        const direction = cardSortDirectionForField(selectedSort, field.field);
        return {
          key: field.field,
          label: sortFieldLabel(field, direction, t),
          selected: direction !== null,
          sortKeyOnPress: nextCardSortKeyForField(selectedSort, field.field),
        };
      },
    ),
  ];
}

export function cardThenSortOptions(
  fieldDefinitions: FieldMeta[],
  selectedSort: string | null,
  priceSource: PriceSource,
  t: TFunction,
  includesPriceChangeSort = false,
  priceSortSources: readonly PriceSource[] = [],
): CardSortOption[] {
  const primary = primaryCardSortKey(selectedSort);
  if (!primary || !offersThenCardSort(selectedSort)) return [];
  return collectionSortableFields(fieldDefinitions, priceSource, t, includesPriceChangeSort, false, priceSortSources)
    .filter((field) => field.field !== cardSortKeyField(primary))
    .map((field) => {
      const direction = thenCardSortDirectionForField(selectedSort, field.field);
      return {
        key: field.field,
        label: sortFieldLabel(field, direction, t),
        selected: direction !== null,
        sortKeyOnPress: nextThenCardSortKeyForField(selectedSort, field.field),
      };
    });
}