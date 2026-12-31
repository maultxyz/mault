import { usePriceSource } from "@/hooks/use-price-source";
import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  cardFilterableFields,
  cardSortableFields,
  cardSortKeyField,
  countActiveCardFilters,
  DEFAULT_CARD_SORT,
  EMPTY_CARD_FILTERS,
  joinCardSortKeys,
  splitCardSortKeys,
  type CardFilters,
  type FieldMeta,
  priceSourceName,
  sortablePriceSources,
} from "@magic-vault/shared";
import { useFeatureFlagLookup } from "@/features/feature-flags/api/use-feature-flag-lookup";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useDebouncedSearchParamText } from "@/hooks/use-debounced-search-param-text";
import { writeTextSearchParam } from "@/lib/card-search-params";
import {
  CARD_GRID_SEARCH_QUERY_PARAM,
  CARD_GRID_SORT_PARAM,
  FLAGGED_CARD_SORT_FIELDS,
} from "@/lib/constants/cards";
import type { CardQueryStateOptions } from "@/lib/interfaces/cards";
import { sortByLabel } from "@/lib/utils";

export function useCardQueryState(
  fieldDefinitions: FieldMeta[],
  external?: {
    filters: CardFilters;
    setFilters: (filters: CardFilters) => void;
  },
  {
    priceSortGameKey = null,
    persistsSearchAndSortInUrl = false,
    offersDuplicatesSort = false,
    filterFieldDefinitions = fieldDefinitions,
  }: CardQueryStateOptions = {},
) {
  const { t } = useTranslation("cards");
  const { source: priceSource } = usePriceSource();
  const { isLoading: isBillingLoading } = useBilling();
  const showsPriceChangeSort = useFeatureFlag("gridPriceChange");
  const isFeatureEnabled = useFeatureFlagLookup();
  const priceSortSources = useMemo(
    () => (priceSortGameKey ? sortablePriceSources(priceSortGameKey, isFeatureEnabled) : []),
    [priceSortGameKey, isFeatureEnabled],
  );
  const isDuplicatesSortEnabled = useFeatureFlag("duplicatesSort");
  const showsDuplicatesSort = offersDuplicatesSort && isDuplicatesSortEnabled;
  const showsAdvancedFilters = useFeatureFlag("advancedCardFilters");
  const [searchParams, setSearchParams] = useSearchParams();
  const { text: searchQuery, setText: setSearchQuery } =
    useDebouncedSearchParamText(CARD_GRID_SEARCH_QUERY_PARAM, {
      isPersistedInUrl: persistsSearchAndSortInUrl,
    });

  const [internalSortKey, setInternalSortKey] = useState<string | null>(
    DEFAULT_CARD_SORT,
  );
  const sortKey = persistsSearchAndSortInUrl
    ? (searchParams.get(CARD_GRID_SORT_PARAM) ?? DEFAULT_CARD_SORT)
    : internalSortKey;
  const setSortKey = useCallback(
    (nextSortKey: string | null) => {
      if (!persistsSearchAndSortInUrl) {
        setInternalSortKey(nextSortKey);
        return;
      }
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          writeTextSearchParam(
            next,
            CARD_GRID_SORT_PARAM,
            nextSortKey ?? DEFAULT_CARD_SORT,
            DEFAULT_CARD_SORT,
          );
          return next;
        },
        { replace: true },
      );
    },
    [persistsSearchAndSortInUrl, setSearchParams],
  );
  const [internalFilters, setInternalFilters] =
    useState<CardFilters>(EMPTY_CARD_FILTERS);
  const filters = external?.filters ?? internalFilters;
  const setFilters = external?.setFilters ?? setInternalFilters;

  const sortableFields = useMemo(
    () =>
      cardSortableFields(fieldDefinitions, priceSource, {
        USD: t("cardToolbar.priceSort.usd"),
        EUR: t("cardToolbar.priceSort.eur"),
        priceSources: Object.fromEntries(
          priceSortSources.map((source) => [source, t("cardToolbar.priceSort.source", { source: priceSourceName(source) })]),
        ),
        priceChange: showsPriceChangeSort
          ? t("cardToolbar.priceSort.change")
          : undefined,
        priceChangeAmount: showsPriceChangeSort
          ? t("cardToolbar.priceSort.changeAmount")
          : undefined,
        duplicates: showsDuplicatesSort
          ? t("cardToolbar.duplicatesSort")
          : undefined,
      }),
    [fieldDefinitions, priceSource, priceSortSources, showsPriceChangeSort, showsDuplicatesSort, t],
  );

  useEffect(() => {
    if (!sortKey || sortKey === DEFAULT_CARD_SORT) return;
    if (persistsSearchAndSortInUrl && fieldDefinitions.length === 0) return;
    const sortKeys = splitCardSortKeys(sortKey);
    const isFlaggedSort = sortKeys.some((key) =>
      FLAGGED_CARD_SORT_FIELDS.includes(cardSortKeyField(key)),
    );
    if (isFlaggedSort && isBillingLoading) return;
    const isOffered = (key: string) =>
      sortableFields.some((f) => f.field === cardSortKeyField(key));
    const [primary = null, then = null] = sortKeys;
    const validPrimary = primary && isOffered(primary) ? primary : null;
    const validThen =
      showsAdvancedFilters && then && isOffered(then) ? then : null;
    const nextSortKey = joinCardSortKeys(validPrimary, validThen);
    if (nextSortKey !== sortKey) setSortKey(nextSortKey);
  }, [
    sortableFields,
    sortKey,
    setSortKey,
    persistsSearchAndSortInUrl,
    fieldDefinitions.length,
    isBillingLoading,
    showsAdvancedFilters,
  ]);

  const filterableFields = useMemo(
    () =>
      showsAdvancedFilters ? sortByLabel(cardFilterableFields(filterFieldDefinitions)) : [],
    [filterFieldDefinitions, showsAdvancedFilters],
  );

  return {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    sortableFields,
    filterableFields,
    showsAdvancedFilters,
    filters,
    setFilters,
    activeFilterCount: countActiveCardFilters(filters),
  };
}
