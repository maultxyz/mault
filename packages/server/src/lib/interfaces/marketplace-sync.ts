import type {
  MarketplaceKey,
  MarketplaceStockRemovalReason,
  MarketplaceStockSyncResult,
  ScannedCard,
} from "@magic-vault/shared";

export type MarketplaceListableCopy = Pick<ScannedCard, "scanId" | "card" | "language" | "condition" | "isFoil" | "foilType" | "stamp">;

export interface StockRemovalCopy {
  removalId: string;
  gameKey: string;
  reason: MarketplaceStockRemovalReason;
  queuedAt: string;
  copy: MarketplaceListableCopy;
}

export interface HeldListedCopyRow {
  guid: string;
  listings: Record<string, string> | null;
  sold_on: string | null;
}

export type MarketplaceStockRemover = (orgId: string) => Promise<MarketplaceStockSyncResult>;

export type MarketplaceStockSyncResults = Partial<Record<MarketplaceKey, MarketplaceStockSyncResult>>;
