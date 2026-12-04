import type { CardPriceChangeSource, SellPriceConfig } from "@magic-vault/shared";
import type { RepriceCardRow } from "./reprice";

export interface CardPriceChangeInsert {
  collectionCardId: number;
  scanGuid: string;
  cardName: string;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  condition: string | null;
  previousPrice: number | null;
  nextPrice: number | null;
  currency: string;
  source: CardPriceChangeSource;
  ruleId: string | null;
  ruleName: string | null;
  runId?: string;
  revertsRunId?: string;
}

export type CardPriceChangeDetails = Omit<
  CardPriceChangeInsert,
  "collectionCardId" | "previousPrice" | "nextPrice"
>;

export interface CardPriceChangeValues {
  previousPrice: number | null;
  nextPrice: number | null;
  ruleId: string | null;
}

export interface CardPriceChangeContext {
  currency: string;
  source: CardPriceChangeSource;
  ruleNames: Map<string, string>;
  runId?: string;
}

export interface EffectiveSellPrice {
  row: RepriceCardRow;
  price: number | null;
}

export interface ManualSellPriceChanges {
  currency: string;
  config: SellPriceConfig;
  pricesBefore: Map<string, EffectiveSellPrice>;
  pricesAfter: Map<string, EffectiveSellPrice>;
  keepsRulePrice: boolean;
}

export interface RepriceRunChangeRow {
  collectionCardId: number;
  previousPrice: number | null;
  nextPrice: number | null;
  details: CardPriceChangeDetails;
}

export type RevertRepriceRunResult =
  | { status: "reverted"; revertedCount: number }
  | { status: "not-found" }
  | { status: "already-reverted" };
