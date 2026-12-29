import {
  CARD_FILTER_BINS_PARAM,
  CARD_FILTER_COLOR_MATCH_PARAM,
  CARD_FILTER_ENABLED_PARAM_VALUE,
  CARD_FILTER_FIELD_CONDITIONS_PARAM,
  CARD_FILTER_FINISH_PARAM,
  CARD_FILTER_EXPORT_STATUS_PARAM,
  CARD_FILTER_LEGACY_HIDE_DOWNLOADED_PARAM,
  CARD_FILTER_MAX_PRICE_PARAM,
  CARD_FILTER_MIN_PRICE_PARAM,
  CARD_FILTER_INTAKE_LOT_PARAM,
  CARD_FILTER_LISTING_READINESS_PARAM,
  CARD_FILTER_MARKETPLACE_LISTING_PARAM,
  CARD_FILTER_MARKETPLACE_LISTING_SEPARATOR,
  CARD_FILTER_LIST_SEARCH_PARAMS,
  CARD_FILTER_MIN_MATCH_PERCENT_PARAM,
  CARD_FILTER_NEEDS_ATTENTION_PARAM,
  CARD_FILTER_NO_BIN_PARAM_VALUE,
  CARD_FILTER_SEARCH_PARAM_NAMES,
  CARD_REVIEW_SEARCH_PARAM,
} from "@/lib/constants/cards";
import {
  PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS,
  PUBLIC_CARD_FINISH_PARAM,
  PUBLIC_CARD_MAX_PRICE_PARAM,
  PUBLIC_CARD_MIN_PRICE_PARAM,
  PUBLIC_CARD_SORT_PARAM,
} from "@/lib/constants/public-cards";
import {
  binConditionSchema,
  CARD_COLOR_MATCHES,
  completeCardFieldConditions,
  DEFAULT_CARD_COLOR_MATCH,
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_CARD_FILTERS,
  type BinCondition,
  EMPTY_PUBLIC_CARD_FILTERS,
  PUBLIC_CARD_FINISHES,
  PUBLIC_CARD_SORTS,
  EXPORT_STATUS_FILTERS,
  LISTING_READINESS_FILTERS,
  MARKETPLACE_KEYS,
  MARKETPLACE_LISTING_STATES,
  type MarketplaceListingFilter,
  type CardFilters,
  type PublicCardFilters,
  type PublicCardSort,
} from "@magic-vault/shared";

function readMarketplaceListingSearchParam(
  searchParams: URLSearchParams,
): MarketplaceListingFilter | null {
  const [marketplaceKey, stateValue] = (
    searchParams.get(CARD_FILTER_MARKETPLACE_LISTING_PARAM) ?? ""
  ).split(CARD_FILTER_MARKETPLACE_LISTING_SEPARATOR);
  const marketplace = MARKETPLACE_KEYS.find((key) => key === marketplaceKey);
  const state = MARKETPLACE_LISTING_STATES.find((option) => option === stateValue);
  return marketplace && state ? { marketplace, state } : null;
}

function readFieldConditionsSearchParam(
  searchParams: URLSearchParams,
): BinCondition[] {
  const value = searchParams.get(CARD_FILTER_FIELD_CONDITIONS_PARAM);
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return completeCardFieldConditions(
      parsed.flatMap((condition, index) => {
        const result = binConditionSchema.safeParse({ ...condition, id: `url-${index}` });
        return result.success ? [result.data] : [];
      }),
    );
  } catch {
    return [];
  }
}

function writeFieldConditionsSearchParam(
  searchParams: URLSearchParams,
  conditions: BinCondition[] | undefined,
) {
  const complete = completeCardFieldConditions(conditions);
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_FIELD_CONDITIONS_PARAM,
    complete.length > 0
      ? JSON.stringify(complete.map(({ field, operator, value }) => ({ field, operator, value })))
      : "",
  );
}

function writeListSearchParam(
  searchParams: URLSearchParams,
  name: string,
  values: readonly string[],
) {
  searchParams.delete(name);
  for (const value of values) searchParams.append(name, value);
}

export function writeTextSearchParam(
  searchParams: URLSearchParams,
  name: string,
  value: string,
  defaultValue = "",
) {
  if (value === defaultValue) searchParams.delete(name);
  else searchParams.set(name, value);
}

export function searchParamsSubsetKey(
  searchParams: URLSearchParams,
  names: readonly string[],
): string {
  const subset = new URLSearchParams();
  for (const name of names) {
    for (const value of searchParams.getAll(name)) subset.append(name, value);
  }
  return subset.toString();
}

export function readPageNumberSearchParam(
  searchParams: URLSearchParams,
  name: string,
): number {
  const pageNumber = Number(searchParams.get(name));
  return Number.isInteger(pageNumber) && pageNumber > 1 ? pageNumber : 1;
}

export function writePageNumberSearchParam(
  searchParams: URLSearchParams,
  name: string,
  pageNumber: number,
) {
  if (pageNumber > 1) searchParams.set(name, String(pageNumber));
  else searchParams.delete(name);
}

function readPriceSearchParam(searchParams: URLSearchParams, name: string): number | null {
  const value = searchParams.get(name);
  if (!value) return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

export function readCardFiltersFromSearchParams(
  searchParams: URLSearchParams,
): CardFilters {
  const minMatchPercent = Number(
    searchParams.get(CARD_FILTER_MIN_MATCH_PERCENT_PARAM),
  );
  const intakeLotGuid = searchParams.get(CARD_FILTER_INTAKE_LOT_PARAM);
  const finish = searchParams.get(CARD_FILTER_FINISH_PARAM);
  const marketplaceListing = readMarketplaceListingSearchParam(searchParams);
  const listingReadiness = LISTING_READINESS_FILTERS.find(
    (option) => option === searchParams.get(CARD_FILTER_LISTING_READINESS_PARAM),
  );
  const exportStatus =
    EXPORT_STATUS_FILTERS.find((option) => option === searchParams.get(CARD_FILTER_EXPORT_STATUS_PARAM)) ??
    (searchParams.get(CARD_FILTER_LEGACY_HIDE_DOWNLOADED_PARAM) === CARD_FILTER_ENABLED_PARAM_VALUE
      ? "notExported"
      : undefined);
  const colorMatch = CARD_COLOR_MATCHES.find(
    (option) => option === searchParams.get(CARD_FILTER_COLOR_MATCH_PARAM),
  );
  const fieldConditions = readFieldConditionsSearchParam(searchParams);
  return {
    ...(colorMatch && colorMatch !== DEFAULT_CARD_COLOR_MATCH ? { colorMatch } : {}),
    ...(fieldConditions.length > 0 ? { fieldConditions } : {}),
    ...(intakeLotGuid ? { intakeLotGuid } : {}),
    ...(marketplaceListing ? { marketplaceListing } : {}),
    ...(listingReadiness ? { listingReadiness } : {}),
    colors: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.colors),
    rarities: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.rarities),
    sets: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.sets),
    foilTypes: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.foilTypes),
    conditions: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.conditions),
    languages: searchParams.getAll(CARD_FILTER_LIST_SEARCH_PARAMS.languages),
    finish:
      PUBLIC_CARD_FINISHES.find((option) => option === finish) ??
      EMPTY_CARD_FILTERS.finish,
    minPrice: readPriceSearchParam(searchParams, CARD_FILTER_MIN_PRICE_PARAM),
    maxPrice: readPriceSearchParam(searchParams, CARD_FILTER_MAX_PRICE_PARAM),
    bins: searchParams
      .getAll(CARD_FILTER_BINS_PARAM)
      .map((value) =>
        value === CARD_FILTER_NO_BIN_PARAM_VALUE ? null : Number(value),
      )
      .filter((bin) => bin === null || Number.isInteger(bin)),
    needsAttention:
      searchParams.get(CARD_FILTER_NEEDS_ATTENTION_PARAM) ===
      CARD_FILTER_ENABLED_PARAM_VALUE,
    ...(exportStatus ? { exportStatus } : {}),
    minMatchPercent:
      Number.isFinite(minMatchPercent) && minMatchPercent > 0
        ? Math.min(minMatchPercent, 100)
        : 0,
  };
}

export function writeCardFiltersToSearchParams(
  searchParams: URLSearchParams,
  filters: CardFilters,
) {
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.colors,
    filters.colors,
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_COLOR_MATCH_PARAM,
    filters.colorMatch ?? DEFAULT_CARD_COLOR_MATCH,
    DEFAULT_CARD_COLOR_MATCH,
  );
  writeFieldConditionsSearchParam(searchParams, filters.fieldConditions);
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.rarities,
    filters.rarities,
  );
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.sets,
    filters.sets,
  );
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.foilTypes,
    filters.foilTypes,
  );
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.conditions,
    filters.conditions,
  );
  writeListSearchParam(
    searchParams,
    CARD_FILTER_LIST_SEARCH_PARAMS.languages,
    filters.languages,
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_FINISH_PARAM,
    filters.finish,
    EMPTY_CARD_FILTERS.finish,
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_MIN_PRICE_PARAM,
    filters.minPrice === null ? "" : String(filters.minPrice),
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_MAX_PRICE_PARAM,
    filters.maxPrice === null ? "" : String(filters.maxPrice),
  );
  writeListSearchParam(
    searchParams,
    CARD_FILTER_BINS_PARAM,
    filters.bins.map((bin) =>
      bin === null ? CARD_FILTER_NO_BIN_PARAM_VALUE : String(bin),
    ),
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_NEEDS_ATTENTION_PARAM,
    filters.needsAttention ? CARD_FILTER_ENABLED_PARAM_VALUE : "",
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_EXPORT_STATUS_PARAM,
    filters.exportStatus ?? "",
  );
  searchParams.delete(CARD_FILTER_LEGACY_HIDE_DOWNLOADED_PARAM);
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_LISTING_READINESS_PARAM,
    filters.listingReadiness ?? "",
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_MARKETPLACE_LISTING_PARAM,
    filters.marketplaceListing
      ? [filters.marketplaceListing.marketplace, filters.marketplaceListing.state].join(
          CARD_FILTER_MARKETPLACE_LISTING_SEPARATOR,
        )
      : "",
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_MIN_MATCH_PERCENT_PARAM,
    filters.minMatchPercent > 0 ? String(filters.minMatchPercent) : "",
  );
  writeTextSearchParam(
    searchParams,
    CARD_FILTER_INTAKE_LOT_PARAM,
    filters.intakeLotGuid ?? "",
  );
}

export function cardFiltersSearchParamsKey(
  searchParams: URLSearchParams,
): string {
  return searchParamsSubsetKey(searchParams, CARD_FILTER_SEARCH_PARAM_NAMES);
}

export function cardGridPathKeepingSearchParams(
  path: string,
  searchParams: URLSearchParams,
  reviewParamValue: string | null,
): string {
  const nextSearchParams = new URLSearchParams(searchParams);
  if (reviewParamValue) {
    nextSearchParams.set(CARD_REVIEW_SEARCH_PARAM, reviewParamValue);
  } else {
    nextSearchParams.delete(CARD_REVIEW_SEARCH_PARAM);
  }
  const search = nextSearchParams.toString();
  return search ? `${path}?${search}` : path;
}

export function readPublicCardSortFromSearchParams(
  searchParams: URLSearchParams,
): PublicCardSort {
  const sort = searchParams.get(PUBLIC_CARD_SORT_PARAM);
  return (
    PUBLIC_CARD_SORTS.find((option) => option === sort) ??
    DEFAULT_PUBLIC_CARD_SORT
  );
}

export function readPublicCardFiltersFromSearchParams(
  searchParams: URLSearchParams,
): PublicCardFilters {
  const finish = searchParams.get(PUBLIC_CARD_FINISH_PARAM);
  return {
    ...EMPTY_PUBLIC_CARD_FILTERS,
    sets: searchParams.getAll(PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.sets),
    rarities: searchParams.getAll(
      PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.rarities,
    ),
    colors: searchParams.getAll(PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.colors),
    foilTypes: searchParams.getAll(
      PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.foilTypes,
    ),
    conditions: searchParams.getAll(
      PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.conditions,
    ),
    languages: searchParams.getAll(
      PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.languages,
    ),
    finish:
      PUBLIC_CARD_FINISHES.find((option) => option === finish) ??
      EMPTY_PUBLIC_CARD_FILTERS.finish,
  };
}

export function writePublicCardFiltersToSearchParams(
  searchParams: URLSearchParams,
  filters: PublicCardFilters,
) {
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.sets,
    filters.sets,
  );
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.rarities,
    filters.rarities,
  );
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.colors,
    filters.colors,
  );
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.foilTypes,
    filters.foilTypes,
  );
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.conditions,
    filters.conditions,
  );
  writeListSearchParam(
    searchParams,
    PUBLIC_CARD_FILTER_LIST_SEARCH_PARAMS.languages,
    filters.languages,
  );
  writeTextSearchParam(
    searchParams,
    PUBLIC_CARD_FINISH_PARAM,
    filters.finish,
    EMPTY_PUBLIC_CARD_FILTERS.finish,
  );
}

export function clearPublicCardPriceSearchParams(
  searchParams: URLSearchParams,
) {
  searchParams.delete(PUBLIC_CARD_MIN_PRICE_PARAM);
  searchParams.delete(PUBLIC_CARD_MAX_PRICE_PARAM);
}
