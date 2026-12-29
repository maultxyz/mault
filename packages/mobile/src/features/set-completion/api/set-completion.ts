import { infiniteQueryOptions, useQuery } from "@tanstack/react-query";
import {
  COLLECTION_CARDS_PAGE_SIZE,
  setCardsApiPath,
  setCompletionListApiPath,
  type Result,
  type SetCardsPage,
  type SetCardsRequest,
  type SetCompletionListQuery,
  type SetCompletionPage,
} from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { apiGet, unwrap } from "@/lib/api/client";

export function useSetCompletionEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return billing.data?.featureFlags?.setCompletion === true;
}

export const setCompletionPagesQueryOptions = (scope: string, query: SetCompletionListQuery) =>
  infiniteQueryOptions({
    queryKey: ["collection-cards", scope, "set-completion", "sets", query] as const,
    queryFn: ({ pageParam }) =>
      unwrap(apiGet<Result<SetCompletionPage>>(setCompletionListApiPath(scope, query, pageParam))),
    initialPageParam: 1,
    getNextPageParam: ({ page, pageSize, total }) => (page * pageSize < total ? page + 1 : undefined),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scope ? previousData : undefined,
    enabled: !!scope,
    staleTime: 0,
  });

export const setCardsPagesQueryOptions = (
  scope: string,
  setCode: string,
  query: Omit<SetCardsRequest, "page" | "pageSize">,
) =>
  infiniteQueryOptions({
    queryKey: ["collection-cards", scope, "set-completion", "cards", setCode, query] as const,
    queryFn: ({ pageParam }) =>
      unwrap(
        apiGet<Result<SetCardsPage>>(
          setCardsApiPath(scope, setCode, { ...query, page: pageParam, pageSize: COLLECTION_CARDS_PAGE_SIZE }),
        ),
      ),
    initialPageParam: 1,
    getNextPageParam: ({ page, pageSize, total }) => (page * pageSize < total ? page + 1 : undefined),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scope && previousQuery.queryKey[4] === setCode ? previousData : undefined,
    enabled: !!scope && !!setCode,
    staleTime: 0,
  });
