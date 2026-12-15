import type { ExportableCard, OrgPricing } from "@magic-vault/shared";

export type ScanExportCard = ExportableCard & { scanId: string };

export interface ExportListingPricesInput {
  orgId: string;
  isStaff: boolean;
  format: string;
  cards: ScanExportCard[];
  pricing: OrgPricing;
}
