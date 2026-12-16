import type { PriceLabelCardsResponse, PriceLabelSource, Result } from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { apiGet, unwrap } from "@/lib/api/client";
import { PRICE_LABELS_QUERY_KEY } from "@/lib/constants/price-labels";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const priceLabelCardsQueryOptions = (orgId: string | null, source: PriceLabelSource, sourceGuid: string) =>
  queryOptions({
    queryKey: [...PRICE_LABELS_QUERY_KEY, orgId, source, sourceGuid] as const,
    queryFn: () =>
      unwrap(
        apiGet<Result<PriceLabelCardsResponse>>(
          `/api/business/price-labels/cards?${new URLSearchParams({ source, guid: sourceGuid })}`,
        ),
      ),
    enabled: !!orgId && !!sourceGuid,
    staleTime: QUERY_STALE_MS,
  });
