import type { OrderSource } from "../interfaces/business.interface";
import type { SalesChannel, SoldSalesChannel } from "../interfaces/sales-channels.interface";

export const SALES_CHANNEL_KEYS = [
  "tcgplayer",
  "cardmarket",
  "manapool",
  "ebay",
  "shopify",
  "inStore",
  "other",
] as const;

export const SALES_CHANNEL_FOR_ORDER_SOURCE: Partial<Record<OrderSource, SalesChannel>> = {
  tcgplayer: "tcgplayer",
  shopify: "shopify",
  manapool: "manapool",
};

export const RESERVATION_PICK_SALES_CHANNEL: SalesChannel = "inStore";

export const TRADE_SALES_CHANNEL = "trade";

export const SALES_CHANNEL_COLORS: Record<SoldSalesChannel | "notSet", string> = {
  tcgplayer: "#2563eb",
  cardmarket: "#0d9488",
  manapool: "#9333ea",
  ebay: "#db2777",
  shopify: "#65a30d",
  inStore: "#d97706",
  trade: "#0891b2",
  other: "#64748b",
  notSet: "#94a3b8",
};
