import { queryOptions } from "@tanstack/react-query";
import { CATALOG_SEARCH_MIN_QUERY_LENGTH, type CardSetOption, type Result } from "@magic-vault/shared";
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

export const cardSearchSetsQueryOptions = (collectionGuid: string, query: string, language: string) =>
  queryOptions({
    queryKey: ["card-search-sets", collectionGuid, query, language] as const,
    queryFn: () =>
      unwrapOr(
        apiGet<Result<CardSetOption[]>>(`/api/cards/sets?${new URLSearchParams({ collectionGuid, q: query, lang: language })}`),
        [],
      ),
    enabled: query.trim().length >= CATALOG_SEARCH_MIN_QUERY_LENGTH,
    staleTime: QUERY_STALE_MS,
  });
