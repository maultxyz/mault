import type { SALES_CHANNEL_KEYS } from "../constants/sales-channels.constant";

export type SalesChannel = (typeof SALES_CHANNEL_KEYS)[number];

export interface BusinessOverviewSalesChannel {
  channel: SalesChannel | null;
  revenue: number | null;
  cardCount: number;
  orderCount: number;
}

export interface SalesChannelMixRow extends BusinessOverviewSalesChannel {
  value: number;
  percent: number;
}

export interface SalesChannelMix {
  showsRevenue: boolean;
  total: number;
  rows: SalesChannelMixRow[];
}
