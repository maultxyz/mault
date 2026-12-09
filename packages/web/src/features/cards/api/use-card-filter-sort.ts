import { usePriceSource } from "@/hooks/use-price-source";
import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  CARD_DUPLICATES_SORT_FIELD,
  CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD,
  CARD_PRICE_CHANGE_SORT_FIELD,
  cardSortableFields,
  DEFAULT_CARD_SORT,
  type FieldMeta,
  EMPTY_CARD_FILTERS,
  type CardFilters,
} from "@magic-vault/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { useDebouncedSearchParamText } from "@/hooks/use-debounced-search-param-text";
import { writeTextSearchParam } from "@/lib/card-search-params";
import {
  CARD_GRID_SEARCH_QUERY_PARAM,
  CARD_GRID_SORT_PARAM,
} from "@/lib/constants/cards";
import type { CardQueryStateOptions } from "@/lib/interfaces/cards";

function splitSortKey(sortKey: string): { field: string; dir: "asc" | "desc" } {
  const i = sortKey.lastIndexOf("-");
  return {
    field: sortKey.slice(0, i),
    dir: sortKey.slice(i + 1) as "asc" | "desc",
  };
}

export function useCardQueryState(
  fieldDefinitions: FieldMeta[],
  external?: {
    filters: CardFilters;
    setFilters: (filters: CardFilters) => void;
  },
  {
    persistsSearchAndSortInUrl = false,
    offersDuplicatesSort = false,
  }: CardQueryStateOptions = {},
) {
  const { t } = useTranslation("cards");
  const { source: priceSource } = usePriceSource();
  const { isLoading: isBillingLoading } = useBilling();
  const showsPriceChangeSort = useFeatureFlag("gridPriceChange");
  const isDuplicatesSortEnabled = useFeatureFlag("duplicatesSort");
  const showsDuplicatesSort = offersDuplicatesSort && isDuplicatesSortEnabled;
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
    [fieldDefinitions, priceSource, showsPriceChangeSort, showsDuplicatesSort, t],
  );

  useEffect(() => {
    if (!sortKey || sortKey === DEFAULT_CARD_SORT) return;
    if (persistsSearchAndSortInUrl && fieldDefinitions.length === 0) return;
    const { field } = splitSortKey(sortKey);
    const isFlaggedSort =
      field === CARD_PRICE_CHANGE_SORT_FIELD ||
      field === CARD_PRICE_CHANGE_AMOUNT_SORT_FIELD ||
      field === CARD_DUPLICATES_SORT_FIELD;
    if (isFlaggedSort && isBillingLoading) return;
    if (!sortableFields.some((f) => f.field === field)) {
      setSortKey(DEFAULT_CARD_SORT);
    }
  }, [
    sortableFields,
    sortKey,
    setSortKey,
    persistsSearchAndSortInUrl,
    fieldDefinitions.length,
    isBillingLoading,
  ]);

  const activeFilterCount =
    filters.colors.length +
    filters.rarities.length +
    filters.bins.length +
    filters.sets.length +
    filters.foilTypes.length +
    filters.conditions.length +
    filters.languages.length +
    (filters.finish === EMPTY_CARD_FILTERS.finish ? 0 : 1) +
    (filters.minPrice === null ? 0 : 1) +
    (filters.maxPrice === null ? 0 : 1) +
    (filters.needsAttention ? 1 : 0) +
    (filters.hideDownloaded ? 1 : 0) +
    (filters.minMatchPercent > 0 ? 1 : 0) +
    (filters.intakeLotGuid ? 1 : 0) +
    (filters.marketplaceListing ? 1 : 0) +
    (filters.listingReadiness ? 1 : 0);

  return {
    searchQuery,
    setSearchQuery,
    sortKey,
    setSortKey,
    sortableFields,
    filters,
    setFilters,
    activeFilterCount,
  };
}
