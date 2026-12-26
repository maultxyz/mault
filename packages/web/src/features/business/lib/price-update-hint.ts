import type { MarketplaceIntegrationMethod } from "@magic-vault/shared";

export function priceUpdateHintKey(method: MarketplaceIntegrationMethod, canExportPriceFile: boolean): string {
  if (method === "csvExport") return canExportPriceFile ? "priceFile.hint" : "priceUpdates.csvExportHint";
  return canExportPriceFile ? "priceFile.pricingToolHint" : "priceUpdates.pricingToolHint";
}
