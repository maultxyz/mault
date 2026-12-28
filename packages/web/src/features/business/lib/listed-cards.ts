import { LISTED_CARDS_PATH } from "@/lib/constants/business";
import {
  LISTED_CARDS_COLLECTION_PARAM,
  LISTED_CARDS_MARKETPLACE_PARAM,
  LISTED_CARDS_SEARCH_PARAM,
  LISTED_CARDS_SORT_PARAM,
} from "@/lib/constants/listings";
import type { ListedCardsFilters } from "@/lib/interfaces/listings";
import { LISTED_CARD_SORTS, marketplaceByKey } from "@magic-vault/shared";

const PARAM_OF_FILTER: Record<keyof ListedCardsFilters, string> = {
  search: LISTED_CARDS_SEARCH_PARAM,
  marketplace: LISTED_CARDS_MARKETPLACE_PARAM,
  collectionGuid: LISTED_CARDS_COLLECTION_PARAM,
  sort: LISTED_CARDS_SORT_PARAM,
};

export function listedCardsFiltersFrom(params: URLSearchParams): ListedCardsFilters {
  return {
    search: params.get(LISTED_CARDS_SEARCH_PARAM) ?? "",
    marketplace: marketplaceByKey(params.get(LISTED_CARDS_MARKETPLACE_PARAM))?.key ?? null,
    collectionGuid: params.get(LISTED_CARDS_COLLECTION_PARAM),
    sort: LISTED_CARD_SORTS.find((sort) => sort === params.get(LISTED_CARDS_SORT_PARAM)) ?? LISTED_CARD_SORTS[0],
  };
}

export function withListedCardsFilters(
  params: URLSearchParams,
  filters: Partial<ListedCardsFilters>,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of Object.keys(filters) as (keyof ListedCardsFilters)[]) {
    const value = filters[key];
    if (!value || value === LISTED_CARD_SORTS[0]) next.delete(PARAM_OF_FILTER[key]);
    else next.set(PARAM_OF_FILTER[key], value);
  }
  return next;
}

export function listedCardsPath(filters: Partial<ListedCardsFilters> = {}): string {
  const search = withListedCardsFilters(new URLSearchParams(), filters).toString();
  return search ? `${LISTED_CARDS_PATH}?${search}` : LISTED_CARDS_PATH;
}
