import { allExportAdapters } from "./card-export";
import type { ExportAdapter } from "./interfaces/card-export.interface";
import type { ResolvedFeatureFlags } from "./interfaces/feature-flags.interface";
import type { Marketplace } from "./interfaces/marketplaces.interface";
import { marketplaceByKey, releasedMarketplaces } from "./marketplaces";

export function marketplaceForExportFormat(format: string): Marketplace | null {
  return marketplaceByKey(allExportAdapters.find((adapter) => adapter.key === format)?.marketplace);
}

export function exportMarketplaceChoices(
  adapter: Pick<ExportAdapter, "marketplace">,
  canListOnMarketplaces: boolean,
  featureFlags: Partial<ResolvedFeatureFlags> | null | undefined,
): Marketplace[] {
  if (!canListOnMarketplaces || featureFlags?.exportListingChoice !== true) return [];
  const marketplaces = releasedMarketplaces(featureFlags);
  return [
    ...marketplaces.filter((marketplace) => marketplace.key === adapter.marketplace),
    ...marketplaces.filter((marketplace) => marketplace.key !== adapter.marketplace),
  ];
}
