import type { CardPriceChangeSource, SellPriceConfig } from "@magic-vault/shared";
import type { cardPriceChanges } from "../../db/schema";
import type { RepriceCardRow } from "./reprice";

export type CardPriceChangeInsert = typeof cardPriceChanges.$inferInsert;

export interface CardPriceChangeValues {
  previousPrice: number | null;
  nextPrice: number | null;
  ruleId: string | null;
}

export interface CardPriceChangeContext {
  orgId: string;
  currency: string;
  source: CardPriceChangeSource;
  userId: string | null;
  ruleNames: Map<string, string>;
}

export interface EffectiveSellPrice {
  row: RepriceCardRow;
  price: number | null;
}

export interface ManualSellPriceChanges {
  orgId: string;
  currency: string;
  userId: string | null;
  config: SellPriceConfig;
  pricesBefore: Map<string, EffectiveSellPrice>;
  pricesAfter: Map<string, EffectiveSellPrice>;
  keepsRulePrice: boolean;
}
