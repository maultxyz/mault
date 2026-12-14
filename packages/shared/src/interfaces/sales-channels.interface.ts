import type { SALES_CHANNEL_KEYS, TRADE_SALES_CHANNEL } from "../constants/sales-channels.constant";

export type SalesChannel = (typeof SALES_CHANNEL_KEYS)[number];

export type SoldSalesChannel = SalesChannel | typeof TRADE_SALES_CHANNEL;

export interface BusinessOverviewSalesChannel {
  channel: SoldSalesChannel | null;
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
