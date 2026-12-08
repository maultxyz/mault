import { infiniteQueryOptions } from "@tanstack/react-query";
import { CATALOG_SEARCH_MIN_QUERY_LENGTH, type CardSearchPage, type Result } from "@magic-vault/shared";
import { apiGet, unwrap } from "@/lib/api/client";

export const cardSearchQueryOptions = (query: string, collectionGuid: string, language: string, setCode: string | null = null) =>
  infiniteQueryOptions({
    queryKey: ["card-search", query, collectionGuid, language, setCode] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ q: query, collectionGuid, lang: language });
      if (pageParam > 0) params.set("offset", String(pageParam));
      if (setCode) params.set("set", setCode);
      return unwrap(apiGet<Result<CardSearchPage>>(`/api/cards/search?${params}`));
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: query.trim().length >= CATALOG_SEARCH_MIN_QUERY_LENGTH,
    staleTime: 60_000,
  });
