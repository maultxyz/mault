export interface PriceSyncFollowUp {
  orgId: string;
  pricesSyncedAt: Date;
  attempts: number;
}

export interface PricesSyncedReport {
  apiUrl: string | undefined;
  apiKey: string | undefined;
  syncedAt: Date;
  retryDelaysMs?: readonly number[];
}
