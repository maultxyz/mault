import { infiniteQueryOptions } from "@tanstack/react-query";
import {
  CATALOG_SEARCH_MIN_QUERY_LENGTH,
  cardSearchScopeParams,
  type CardSearchPage,
  type CardSearchScope,
  type PlayingCard,
  type Result,
} from "@magic-vault/shared";
import { apiGet, unwrap } from "@/lib/api/client";

export const cardSearchQueryOptions = (query: string, scope: CardSearchScope, language: string, setCode: string | null = null) =>
  infiniteQueryOptions({
    queryKey: ["card-search", query, scope, language, setCode] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ q: query, ...cardSearchScopeParams(scope), lang: language });
      if (pageParam > 0) params.set("offset", String(pageParam));
      if (setCode) params.set("set", setCode);
      return unwrap(apiGet<Result<CardSearchPage>>(`/api/cards/search?${params}`));
    },
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: query.trim().length >= CATALOG_SEARCH_MIN_QUERY_LENGTH,
    staleTime: 60_000,
  });

export function randomSampleCards(gameKey: string, lang: string, count: number): Promise<PlayingCard[]> {
  const params = new URLSearchParams({ gameKey, lang, count: String(count) });
  return unwrap(apiGet<Result<PlayingCard[]>>(`/api/cards/random-sample?${params}`));
}
