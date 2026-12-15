import { queryOptions } from "@tanstack/react-query";
import {
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
  cardSearchScopeParams,
  type CardSearchScope,
  type CardSetOption,
  type Result,
} from "@magic-vault/shared";
import { apiGet, unwrapOr } from "@/lib/api/client";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const cardSetsQueryOptions = (collectionGuid: string | null) =>
  queryOptions({
    queryKey: ["card-sets", collectionGuid] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<CardSetOption[]>>(`/api/cards/sets?${new URLSearchParams({ collectionGuid: collectionGuid ?? "" })}`),
        [],
      ),
    enabled: !!collectionGuid,
    staleTime: QUERY_STALE_MS,
  });

export const cardSearchSetsQueryOptions = (scope: CardSearchScope, query: string, language: string) =>
  queryOptions({
    queryKey: ["card-search-sets", scope, query, language] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<CardSetOption[]>>(`/api/cards/sets?${new URLSearchParams({ ...cardSearchScopeParams(scope), q: query, lang: language })}`),
        [],
      ),
    enabled: query.trim().length >= CATALOG_SEARCH_MIN_QUERY_LENGTH,
    staleTime: QUERY_STALE_MS,
  });
