import { apiGet } from "@/lib/api/client";
import {
  CARD_ACTIVITY_LIMIT_PARAM,
  CARD_ACTIVITY_OFFSET_PARAM,
  CARD_ACTIVITY_PAGE_SIZE,
  CARD_ACTIVITY_QUERY_KEY,
  CARD_ACTIVITY_STALE_MS,
  EMPTY_CARD_ACTIVITY,
  type CardActivity,
  type Result,
} from "@magic-vault/shared";
import { infiniteQueryOptions } from "@tanstack/react-query";

export const cardActivityQueryOptions = (
  collectionGuid: string | undefined,
  scanId: string,
) =>
  infiniteQueryOptions({
    queryKey: [CARD_ACTIVITY_QUERY_KEY, scanId] as const,
    queryFn: ({ signal, pageParam }) => {
      const params = new URLSearchParams({
        [CARD_ACTIVITY_OFFSET_PARAM]: String(pageParam),
        [CARD_ACTIVITY_LIMIT_PARAM]: String(CARD_ACTIVITY_PAGE_SIZE),
      });
      return apiGet<Result<CardActivity | null>>(
        `/api/collections/${collectionGuid}/cards/${scanId}/activity?${params}`,
        { signal },
      ).then((result) => result.data ?? EMPTY_CARD_ACTIVITY);
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
    enabled: !!collectionGuid,
    staleTime: CARD_ACTIVITY_STALE_MS,
  });
