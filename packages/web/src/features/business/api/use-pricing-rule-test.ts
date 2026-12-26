import {
  businessKeys,
  fetchPricingPipeline,
  pricingTestCardsQueryOptions,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PRICING_EXAMPLE_DEBOUNCE_MS } from "@/lib/constants/business";
import type { PricingRuleTest, PricingRuleTestOptions } from "@/lib/interfaces/business";
import {
  pricingPipelineRequestSchema,
  sellRulesWith,
  type PricingPipelineRequest,
} from "@magic-vault/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";

export function usePricingRuleTest({ ruleId, rule, isNew }: PricingRuleTestOptions): PricingRuleTest {
  const { orgId, settings } = useBusinessAccess();
  const { canPriceMarketplaces } = usePhonePricing();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(orgId));
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const cardsOfRule = useQuery(pricingTestCardsQueryOptions(orgId, "", isNew ? null : ruleId));
  const hasNoRuleCards = !isNew && cardsOfRule.data?.length === 0;
  const anyCards = useQuery({
    ...pricingTestCardsQueryOptions(orgId, "", null),
    enabled: !!orgId && (isNew || hasNoRuleCards),
  });
  const suggestedCards = hasNoRuleCards ? anyCards : cardsOfRule;
  const scanId = selectedScanId ?? suggestedCards.data?.[0]?.scanId ?? null;
  const testedSell = settings && rule ? sellRulesWith(settings.sell, rule) : null;
  const parsed = pricingPipelineRequestSchema.safeParse({
    priceSource: orgSettings?.priceSource,
    conditionMultipliers: orgSettings?.conditionMultipliers,
    sell: testedSell,
    buylist: settings?.buylist,
    scanId,
    countsInventory: false,
  });
  const requestJson = parsed.success && scanId ? JSON.stringify(parsed.data) : null;
  const testedRequestJson = useDebouncedValue(requestJson, PRICING_EXAMPLE_DEBOUNCE_MS);
  const example = useQuery({
    queryKey: businessKeys.pricingPipeline(orgId, "example", testedRequestJson),
    queryFn: () => fetchPricingPipeline(JSON.parse(testedRequestJson ?? "null") as PricingPipelineRequest),
    enabled: testedRequestJson != null,
    placeholderData: keepPreviousData,
  });

  return {
    preview: {
      preview: example.data ?? null,
      inventory: null,
      isDraftValid: rule !== null,
      isUpdating: example.isFetching || requestJson !== testedRequestJson,
      isError: example.isError || suggestedCards.isError,
      retry: () => {
        if (suggestedCards.isError) void suggestedCards.refetch();
        if (example.isError) void example.refetch();
      },
    },
    rules: testedSell?.rules ?? settings?.sell.rules ?? [],
    fallbackRule: testedSell?.fallbackRule ?? settings?.sell.fallbackRule ?? null,
    marketplacePricing: canPriceMarketplaces ? (settings?.sell.marketplaces ?? null) : null,
    scanId,
    isLoadingCards: suggestedCards.isPending,
    selectCard: setSelectedScanId,
  };
}
