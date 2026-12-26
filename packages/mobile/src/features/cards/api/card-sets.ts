import { queryOptions } from "@tanstack/react-query";
import {
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
  cardSearchScopeParams,
  type CardSearchScope,
  type CardSetOption,
  type Result,
  type SetPrintingOption,
} from "@magic-vault/shared";
import { apiGet, unwrap, unwrapOr } from "@/lib/api/client";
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

export const setPrintingsQueryOptions = (collectionGuid: string | null, setCode: string) =>
  queryOptions({
    queryKey: ["set-printings", collectionGuid, setCode] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<SetPrintingOption[]>>(
          `/api/cards/set-printings?${new URLSearchParams({ collectionGuid: collectionGuid ?? "", set: setCode })}`,
        ),
      ),
    enabled: !!collectionGuid && !!setCode,
    staleTime: QUERY_STALE_MS,
  });
