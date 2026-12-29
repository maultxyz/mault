import { apiGet } from "@/lib/api/client";
import { SET_COMPLETION_QUERY_KEY } from "@/lib/constants/set-completion";
import {
  setCardsApiPath,
  setCompletionListApiPath,
  type Result,
  type SetCardsPage,
  type SetCardsRequest,
  type SetCompletionListQuery,
  type SetCompletionPage,
} from "@magic-vault/shared";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

async function dataOf<T>(request: Promise<Result<T>>): Promise<T> {
  const result = await request;
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}

export const setCompletionPageQueryOptions = (scope: string, query: SetCompletionListQuery, page: number) => {
  const path = setCompletionListApiPath(scope, query, page);
  return queryOptions({
    queryKey: [SET_COMPLETION_QUERY_KEY, scope, "sets", path] as const,
    queryFn: ({ signal }) => dataOf(apiGet<Result<SetCompletionPage>>(path, { signal })),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
};

export const setCardsPageQueryOptions = (scope: string, setCode: string, request: SetCardsRequest) => {
  const path = setCardsApiPath(scope, setCode, request);
  return queryOptions({
    queryKey: [SET_COMPLETION_QUERY_KEY, scope, "cards", setCode, path] as const,
    queryFn: ({ signal }) => dataOf(apiGet<Result<SetCardsPage>>(path, { signal })),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scope && previousQuery.queryKey[3] === setCode ? previousData : undefined,
    staleTime: 0,
  });
};
