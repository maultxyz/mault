import type {
  HeldPricesRequest,
  PricingAttentionPage,
  PricingAttentionView,
  PricingInventorySummary,
  PricingPipeline,
  PricingPipelineRequest,
  PricingRule,
  PricingTestCards,
  ResolvedHeldPrices,
  Result,
  SellPriceConfig,
} from "@magic-vault/shared";
import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";
import { PRICING_PIPELINE_QUERY_KEY } from "@/lib/constants/business";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export function savePricingRule(rule: PricingRule): Promise<SellPriceConfig> {
  return unwrap(apiPut<Result<SellPriceConfig>>(`/api/business/pricing-rules/${rule.id}`, rule));
}

export function deletePricingRule(ruleId: string): Promise<SellPriceConfig> {
  return unwrap(apiDelete<Result<SellPriceConfig>>(`/api/business/pricing-rules/${ruleId}`));
}

export function fetchPricingPipeline(request: PricingPipelineRequest): Promise<PricingPipeline> {
  return unwrap(apiPost<Result<PricingPipeline>>("/api/business/pricing-pipeline", request));
}

export const pricingTestCardsQueryOptions = (orgId: string | null, search: string, ruleId: string | null) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  else if (ruleId) params.set("ruleId", ruleId);
  return queryOptions({
    queryKey: [...PRICING_PIPELINE_QUERY_KEY, "cards", orgId, params.toString()] as const,
    queryFn: async () => {
      const { cards } = await unwrap(
        apiGet<Result<PricingTestCards>>(`/api/business/pricing-pipeline/cards?${params.toString()}`),
      );
      return cards;
    },
    enabled: !!orgId,
    staleTime: QUERY_STALE_MS,
  });
};

export const pricingInventorySummaryQueryOptions = (orgId: string | null, isEnabled: boolean) =>
  queryOptions({
    queryKey: [...PRICING_PIPELINE_QUERY_KEY, "summary", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<PricingInventorySummary>>("/api/business/pricing-pipeline/summary")),
    enabled: !!orgId && isEnabled,
    staleTime: QUERY_STALE_MS,
  });

export const pricingAttentionQueryOptions = (orgId: string | null, view: PricingAttentionView, search: string) =>
  infiniteQueryOptions({
    queryKey: [...PRICING_PIPELINE_QUERY_KEY, "attention", orgId, view, search] as const,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ view, page: String(pageParam) });
      if (search) params.set("search", search);
      return unwrap(
        apiGet<Result<PricingAttentionPage>>(`/api/business/pricing-pipeline/attention?${params.toString()}`),
      );
    },
    initialPageParam: 1,
    getNextPageParam: (last: PricingAttentionPage) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
    enabled: !!orgId,
    placeholderData: keepPreviousData,
  });

export function resolveHeldPrices(request: HeldPricesRequest): Promise<ResolvedHeldPrices> {
  return unwrap(apiPost<Result<ResolvedHeldPrices>>("/api/business/pricing-pipeline/held", request));
}
