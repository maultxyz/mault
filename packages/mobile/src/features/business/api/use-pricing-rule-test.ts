import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  pricingPipelineRequestSchema,
  sellRulesWith,
  type PricingPipelineRequest,
} from "@magic-vault/shared";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { fetchPricingPipeline, pricingTestCardsQueryOptions } from "@/features/business/api/pricing-rules";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICING_PIPELINE_QUERY_KEY, PRICING_TEST_DEBOUNCE_MS } from "@/lib/constants/business";
import type { PricingRuleTest, PricingRuleTesterProps } from "@/lib/interfaces/business";

export function usePricingRuleTest({ ruleId, rule, isNew }: PricingRuleTesterProps): PricingRuleTest {
  const orgId = useActiveOrgId();
  const { data: settings } = useQuery(businessSettingsQueryOptions(orgId));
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
  const testedSell = useMemo(
    () => (settings && rule ? sellRulesWith(settings.settings.sell, rule) : null),
    [settings, rule],
  );
  const parsed = pricingPipelineRequestSchema.safeParse({
    priceSource: orgSettings?.priceSource,
    conditionMultipliers: orgSettings?.conditionMultipliers,
    sell: testedSell,
    buylist: settings?.settings.buylist,
    scanId,
    countsInventory: false,
  });
  const requestJson = parsed.success && scanId ? JSON.stringify(parsed.data) : null;
  const testedRequestJson = useDebouncedValue(requestJson, PRICING_TEST_DEBOUNCE_MS);
  const pipeline = useQuery({
    queryKey: [...PRICING_PIPELINE_QUERY_KEY, "example", orgId, testedRequestJson],
    queryFn: () => fetchPricingPipeline(JSON.parse(testedRequestJson ?? "null") as PricingPipelineRequest),
    enabled: testedRequestJson != null,
    placeholderData: keepPreviousData,
  });

  return {
    pipeline: pipeline.data ?? null,
    testedRules: testedSell?.rules ?? settings?.settings.sell.rules ?? [],
    fallbackRule: testedSell?.fallbackRule ?? settings?.settings.sell.fallbackRule ?? null,
    hasNoCards: suggestedCards.data?.length === 0 && !scanId,
    isError: pipeline.isError || suggestedCards.isError,
    isUpdating: pipeline.isFetching || requestJson !== testedRequestJson,
    retry: () => {
      if (suggestedCards.isError) void suggestedCards.refetch();
      if (pipeline.isError) void pipeline.refetch();
    },
    selectCard: setSelectedScanId,
  };
}
