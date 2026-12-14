import { apiGet, apiPost, apiPut } from "@/lib/api/client";
import type {
  MarketplaceKey,
  MarketplaceSettingsInput,
  MarketplaceSettingsResult,
  MarketplaceStatusList,
  MarketplaceStockRemovalList,
  MarketplaceStockRemovedResult,
  MarketplaceStockSyncResult,
  Result,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const marketplaceKeys = {
  root: (orgId: string | undefined) => ["marketplaces", orgId] as const,
  status: (orgId: string | undefined) => [...marketplaceKeys.root(orgId), "status"] as const,
  stockRemovals: (orgId: string | undefined, marketplace: MarketplaceKey) =>
    [...marketplaceKeys.root(orgId), "stock-removals", marketplace] as const,
};

export const marketplaceStatusQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: marketplaceKeys.status(orgId),
    queryFn: () => apiGet<Result<MarketplaceStatusList>>("/api/business/marketplaces"),
    enabled: !!orgId,
  });

export const marketplaceStockRemovalsQueryOptions = (orgId: string | undefined, marketplace: MarketplaceKey) =>
  queryOptions({
    queryKey: marketplaceKeys.stockRemovals(orgId, marketplace),
    queryFn: () =>
      apiGet<Result<MarketplaceStockRemovalList>>(`/api/business/marketplaces/${marketplace}/stock-removals`),
    enabled: !!orgId,
  });

export function saveMarketplaceSettings(marketplace: MarketplaceKey, input: MarketplaceSettingsInput) {
  return apiPut<Result<MarketplaceSettingsResult>>(`/api/business/marketplaces/${marketplace}`, input);
}

export function markMarketplaceStockRemoved(marketplace: MarketplaceKey, removalIds: string[]) {
  return apiPost<Result<MarketplaceStockRemovedResult>>(
    `/api/business/marketplaces/${marketplace}/stock-removals/removed`,
    { removalIds },
  );
}

export function sendMarketplaceStockChanges(marketplace: MarketplaceKey) {
  return apiPost<Result<MarketplaceStockSyncResult>>(`/api/business/marketplaces/${marketplace}/stock-sync`, {});
}
