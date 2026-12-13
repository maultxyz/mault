import { queryOptions } from "@tanstack/react-query";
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
import { apiGet, apiPost, apiPut, unwrap } from "@/lib/api/client";

export const marketplaceKeys = {
  root: (orgId: string | null) => ["marketplaces", orgId] as const,
  status: (orgId: string | null) => [...marketplaceKeys.root(orgId), "status"] as const,
  stockRemovals: (orgId: string | null, marketplace: MarketplaceKey) =>
    [...marketplaceKeys.root(orgId), "stock-removals", marketplace] as const,
};

export const marketplaceStatusQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: marketplaceKeys.status(orgId),
    queryFn: () => apiGet<Result<MarketplaceStatusList>>("/api/business/marketplaces"),
    enabled: !!orgId,
  });

export const marketplaceStockRemovalsQueryOptions = (orgId: string | null, marketplace: MarketplaceKey, isEnabled: boolean) =>
  queryOptions({
    queryKey: marketplaceKeys.stockRemovals(orgId, marketplace),
    queryFn: () =>
      unwrap(apiGet<Result<MarketplaceStockRemovalList>>(`/api/business/marketplaces/${marketplace}/stock-removals`)),
    enabled: !!orgId && isEnabled,
  });

export function saveMarketplaceSettings(marketplace: MarketplaceKey, input: MarketplaceSettingsInput) {
  return unwrap(apiPut<Result<MarketplaceSettingsResult>>(`/api/business/marketplaces/${marketplace}`, input));
}

export function markMarketplaceStockRemoved(marketplace: MarketplaceKey, removalIds: string[]) {
  return unwrap(
    apiPost<Result<MarketplaceStockRemovedResult>>(`/api/business/marketplaces/${marketplace}/stock-removals/removed`, {
      removalIds,
    }),
  );
}

export function sendMarketplaceStockChanges(marketplace: MarketplaceKey) {
  return unwrap(apiPost<Result<MarketplaceStockSyncResult>>(`/api/business/marketplaces/${marketplace}/stock-sync`, {}));
}
