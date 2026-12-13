import type { MarketplaceKey } from "@magic-vault/shared";
import type { MarketplaceStockRemover } from "../interfaces/marketplace-sync";
import { sendManapoolStockRemovals } from "../manapool/stock-removal";

export const MARKETPLACE_STOCK_REMOVERS: Partial<Record<MarketplaceKey, MarketplaceStockRemover>> = {
  manapool: sendManapoolStockRemovals,
};
