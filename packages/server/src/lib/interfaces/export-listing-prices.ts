import type { ExportableCard, MarketplaceKey, OrgPricing } from "@magic-vault/shared";

export type ScanExportCard = ExportableCard & { scanId: string };

export interface ExportListingPricesInput {
  orgId: string;
  isStaff: boolean;
  format: string;
  listedOn?: MarketplaceKey | null;
  cards: ScanExportCard[];
  pricing: OrgPricing;
}
