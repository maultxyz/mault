import type {
  PRICE_LABEL_ROUNDING_MODES,
  PRICE_LABEL_SOURCES,
} from "../constants/price-labels.constant";
import type { CardCondition } from "./card-condition.interface";

export type PriceLabelSource = (typeof PRICE_LABEL_SOURCES)[number];

export type PriceLabelRoundingMode = (typeof PRICE_LABEL_ROUNDING_MODES)[number];

export interface PriceLabelCard {
  scanId: string;
  sku: string;
  name: string;
  setName: string;
  setCode: string;
  collectorNumber: string;
  isFoil: boolean;
  foilType: string | null;
  condition: CardCondition;
  language: string | null;
  marketPrice: number | null;
  sellPrice: number | null;
  storageCode?: string | null;
}

export interface PriceLabelCardsResponse {
  sourceName: string;
  currency: string;
  total: number;
  cards: PriceLabelCard[];
}

export interface PriceLabelItem {
  card: PriceLabelCard;
  labelPrice: number | null;
  hasCustomPrice: boolean;
}

export interface PriceLabelLayout {
  padding: number;
  contentWidth: number;
  contentHeight: number;
  barcodeHeight: number;
  barcodeBarHeight: number;
  skuFontSize: number;
  priceWidth: number;
  textWidth: number;
  priceText: string;
  nameFontSize: number;
  nameMaxLines: number;
  priceFontSize: number;
  detailFontSize: number;
}

export interface PriceLabelLayoutOptions {
  showsPrices: boolean;
  showsBarcodes: boolean;
  formatLabelPrice: (price: number) => string;
}
