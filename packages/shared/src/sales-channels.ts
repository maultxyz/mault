import { SALES_CHANNEL_FOR_ORDER_SOURCE, SALES_CHANNEL_KEYS } from "./constants/sales-channels.constant";
import type { OrderSource } from "./interfaces/business.interface";
import type { SalesChannel } from "./interfaces/sales-channels.interface";

export function isSalesChannel(value: unknown): value is SalesChannel {
  return typeof value === "string" && (SALES_CHANNEL_KEYS as readonly string[]).includes(value);
}

export function salesChannelForOrderSource(source: OrderSource): SalesChannel | null {
  return SALES_CHANNEL_FOR_ORDER_SOURCE[source] ?? null;
}
