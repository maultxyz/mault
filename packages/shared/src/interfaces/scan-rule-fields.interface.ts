import type {
  SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE,
  SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD,
} from "../constants/scan-rule-fields.constant";
import type { PriceSource } from "./price-source.interface";

export interface CollectionCopyCounts {
  printing: number;
  name: number;
  setCard?: number | null;
}

export interface CollectionCopyCountsResponse {
  printings: [string, number][];
  names: [string, number][];
  setCards?: [string, number][];
}

export interface ScanRuleState {
  isFoil?: boolean;
  foilType?: string | null;
  stamp?: string | null;
  collectionCopies?: CollectionCopyCounts | null;
}

export interface CardLanguageRuleFieldOptions {
  gameLanguages?: readonly string[];
  label?: string;
  unavailableReason?: string;
}

export type ScanRuleMarketValueField = (typeof SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE)[PriceSource];

export type ScanRulePriceFigureField = keyof typeof SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD;

export interface ScanRuleFieldLabels extends Record<ScanRuleMarketValueField | ScanRulePriceFigureField, string> {
  foil: string;
  foilType: string;
  matchPercent: string;
  cardKingdomBuylist?: string;
  cardKingdomBuylistPrice?: string;
  collectorNumber: string;
  foilOption: string;
  nonFoilOption: string;
  game?: string;
  stamp?: string;
  language?: string;
  collectionPrintingCopies?: string;
  collectionNameCopies?: string;
  missingFromSet?: string;
  missingFromPlayset?: string;
}

export interface BinCopyRuleFieldLabels {
  copies: string;
  printing: string;
  name: string;
  field: (fieldLabel: string) => string;
  samePrinting: string;
  sameName: string;
  sameField: (fieldLabel: string) => string;
}

export type BinCopyCounts = Record<string, number | null>;
