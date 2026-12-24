import { businessKeys, fetchPricingPipeline } from "@/features/business/api/business";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { PRICING_EXAMPLE_DEBOUNCE_MS, PRICING_INVENTORY_DEBOUNCE_MS } from "@/lib/constants/business";
import type { PricingPreviewOptions, PricingPreviewState } from "@/lib/interfaces/business";
import { pricingPipelineRequestSchema, type PricingPipelineRequest } from "@magic-vault/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useWatch } from "react-hook-form";

export function usePricingWorkspaceEnabled(): boolean {
  return useFeatureFlag("pricingPipeline");
}

export function usePricingPreview({ drafts, scanId }: PricingPreviewOptions): PricingPreviewState {
  const { orgDraft, businessDraft, isDirty } = drafts;
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const priceSource = useWatch({ control: orgDraft.control, name: "priceSource" });
  const conditionMultipliers = useWatch({ control: orgDraft.control, name: "conditionMultipliers" });
  const sell = useWatch({ control: businessDraft.control, name: "sell" });
  const buylist = useWatch({ control: businessDraft.control, name: "buylist" });
  const isReady =
    !!orgId && !orgDraft.isLoading && !businessDraft.isLoading && businessDraft.canManage;
  const parsed = pricingPipelineRequestSchema.safeParse({
    priceSource,
    conditionMultipliers,
    sell: { rules: sell.rules, fallbackRule: sell.fallbackRule },
    buylist,
    scanId: null,
    countsInventory: false,
  });
  const settingsJson = isReady && parsed.success ? JSON.stringify(parsed.data) : null;
  const exampleSettingsJson = useDebouncedValue(settingsJson, PRICING_EXAMPLE_DEBOUNCE_MS);
  const inventoryJson = useDebouncedValue(isDirty ? settingsJson : null, PRICING_INVENTORY_DEBOUNCE_MS);
  const example = useQuery({
    queryKey: [...businessKeys.pricingPipeline(orgId, "example", exampleSettingsJson), scanId],
    queryFn: () => {
      const settings = JSON.parse(exampleSettingsJson ?? "null") as PricingPipelineRequest;
      return fetchPricingPipeline({ ...settings, scanId });
    },
    enabled: exampleSettingsJson != null && scanId != null,
    placeholderData: keepPreviousData,
  });
  const inventory = useQuery({
    queryKey: businessKeys.pricingPipeline(orgId, "inventory", inventoryJson),
    queryFn: () => {
      const settings = JSON.parse(inventoryJson ?? "null") as PricingPipelineRequest;
      return fetchPricingPipeline({ ...settings, countsInventory: true });
    },
    enabled: inventoryJson != null,
  });
  const isCountCurrent =
    isDirty && settingsJson != null && inventoryJson === settingsJson && !inventory.isFetching;

  const counted = isCountCurrent ? inventory.data : undefined;

  return {
    preview: isReady && scanId ? (example.data ?? null) : null,
    inventory: counted?.inventory
      ? { ...counted.inventory, currency: counted.currency, currentCurrency: counted.currentCurrency }
      : null,
    isDraftValid: parsed.success,
    isUpdating: settingsJson != null && (example.isFetching || exampleSettingsJson !== settingsJson),
    isError: example.isError,
    retry: () => void example.refetch(),
  };
}
