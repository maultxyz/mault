import { SALE_CHANNELS } from "./constants/business.constant";
import {
  SALES_CHANNEL_FOR_ORDER_SOURCE,
  SALES_CHANNEL_KEYS,
  TRADE_SALES_CHANNEL,
} from "./constants/sales-channels.constant";
import type { OrderSource, SaleChannel } from "./interfaces/business.interface";
import type {
  BusinessOverviewSalesChannel,
  SalesChannel,
  SalesChannelMix,
  SoldSalesChannel,
} from "./interfaces/sales-channels.interface";

export function isSalesChannel(value: unknown): value is SalesChannel {
  return typeof value === "string" && (SALES_CHANNEL_KEYS as readonly string[]).includes(value);
}

export function isSaleChannel(value: unknown): value is SaleChannel {
  return typeof value === "string" && (SALE_CHANNELS as readonly string[]).includes(value);
}

export function isSoldSalesChannel(value: unknown): value is SoldSalesChannel {
  return value === TRADE_SALES_CHANNEL || isSalesChannel(value);
}

export function salesChannelForOrderSource(source: OrderSource): SalesChannel | null {
  return SALES_CHANNEL_FOR_ORDER_SOURCE[source] ?? null;
}

export function salesChannelMix(channels: BusinessOverviewSalesChannel[]): SalesChannelMix {
  const showsRevenue = channels.every((channel) => channel.revenue !== null);
  const valued = channels.map((channel) => ({
    ...channel,
    value: showsRevenue ? (channel.revenue ?? 0) : channel.cardCount,
  }));
  const total = valued.reduce((sum, channel) => sum + channel.value, 0);
  return {
    showsRevenue,
    total,
    rows: valued
      .sort((first, second) => second.value - first.value)
      .map((channel) => ({
        ...channel,
        percent: total > 0 ? Math.round((channel.value / total) * 100) : 0,
      })),
  };
}
